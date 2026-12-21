//! The sign-in window of macOS and of iOS (`ASWebAuthenticationSession`). It is a small window
//! (on iOS, a sheet) of the system, with no address bar, that uses the accounts of the browser of the person. When
//! the sign-in ends, the system closes the window by itself and gives the address that came
//! back (`contagorda://auth?code=...`) to the app. Nothing stays open in the browser, and the
//! address `contagorda://` does not have to be registered: the session takes it.

use std::cell::RefCell;
use std::sync::mpsc;

use block2::RcBlock;
use objc2::rc::Retained;
use objc2::runtime::ProtocolObject;
use objc2::{define_class, msg_send, AllocAnyThread, DefinedClass, MainThreadMarker, MainThreadOnly};
use objc2_authentication_services::{ASPresentationAnchor, ASWebAuthenticationPresentationContextProviding, ASWebAuthenticationSession};
use objc2_foundation::{NSError, NSObject, NSObjectProtocol, NSString, NSURL};
use tauri::{AppHandle, Manager};

define_class!(
    // Tells the session which window of the app the sign-in belongs to.
    #[unsafe(super(NSObject))]
    #[thread_kind = MainThreadOnly]
    #[name = "ContaGordaAuthAnchor"]
    #[ivars = Retained<ASPresentationAnchor>]
    struct Anchor;

    unsafe impl NSObjectProtocol for Anchor {}

    unsafe impl ASWebAuthenticationPresentationContextProviding for Anchor {
        #[unsafe(method_id(presentationAnchorForWebAuthenticationSession:))]
        fn anchor(&self, _session: &ASWebAuthenticationSession) -> Retained<ASPresentationAnchor> {
            self.ivars().clone()
        }
    }
);

impl Anchor {
    fn new(mtm: MainThreadMarker, window: Retained<ASPresentationAnchor>) -> Retained<Self> {
        let this = Self::alloc(mtm).set_ivars(window);

        unsafe { msg_send![super(this), init] }
    }
}

thread_local! {
    /// The session that waits for the person, and its anchor. The system keeps only a weak
    /// link to the anchor, so the app must hold both until the session ends.
    static LIVE: RefCell<Option<(Retained<ASWebAuthenticationSession>, Retained<Anchor>)>> = const { RefCell::new(None) };
}

/// The answer of a session: the address that came back, nothing (the person closed the
/// window), or an error.
type Answer = Result<Option<String>, String>;

/// session opens the sign-in window for `url` and waits for an address with `scheme`.
pub async fn session(app: AppHandle, url: String, scheme: String) -> Answer {
    let (send, receive) = mpsc::channel::<Answer>();
    let on_main = send.clone();
    let handle = app.clone();

    // The webview gives its window (the anchor of the sign-in) on the main thread.
    let window = handle.get_webview_window("main").ok_or("the app has no window")?;

    window
        .with_webview(move |webview| {
            // This runs on the main thread, inside the loop of the app. A panic here would go
            // up that loop and close the app: it is caught, and the sign-in fails with a
            // message that the person can read and send to us.
            let started = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                anchor_window(&webview).and_then(|anchor| start(anchor, &url, &scheme, on_main.clone()))
            }))
            .unwrap_or_else(|panic| Err(format!("the sign-in window failed: {}", panic_text(&panic))));

            if let Err(error) = started {
                let _ = on_main.send(Err(error));
            }
        })
        .map_err(|e| e.to_string())?;

    let answer = tauri::async_runtime::spawn_blocking(move || receive.recv().unwrap_or(Ok(None)))
        .await
        .map_err(|e| e.to_string())?;

    // The session is done: let the system free it.
    let _ = app.run_on_main_thread(|| {
        // `try_borrow_mut`: a session that is in use at this moment is left for the next sign-in to replace.
        let _ = std::panic::catch_unwind(|| {
            LIVE.with(|live| {
                if let Ok(mut live) = live.try_borrow_mut() {
                    live.take();
                }
            })
        });
    });

    answer
}

/// cancel closes the sign-in window, as if the person closed it.
pub fn cancel(app: &AppHandle) {
    let _ = app.run_on_main_thread(|| {
        let _ = std::panic::catch_unwind(|| {
            // The session is taken out of the cell before the call: the system can answer
            // inside `cancel`, and nothing must hold the cell then.
            let session = LIVE.with(|live| live.try_borrow().ok().and_then(|live| live.as_ref().map(|(session, _)| session.clone())));

            if let Some(session) = session {
                unsafe { session.cancel() };
            }
        });
    });
}

/// anchor_window gives the window that the sign-in belongs to. The bindings name the type
/// of an anchor in a general way: it is an `NSWindow` on macOS and a `UIWindow` on iOS.
#[cfg(target_os = "macos")]
fn anchor_window(webview: &tauri::webview::PlatformWebview) -> Result<Retained<ASPresentationAnchor>, String> {
    let pointer = webview.ns_window() as *mut ASPresentationAnchor;

    unsafe { Retained::retain(pointer) }.ok_or_else(|| "the app has no window".to_string())
}

#[cfg(target_os = "ios")]
fn anchor_window(webview: &tauri::webview::PlatformWebview) -> Result<Retained<ASPresentationAnchor>, String> {
    let view = webview.inner() as *mut objc2::runtime::AnyObject;

    // The window of the web view (`UIView.window`).
    let pointer: *mut ASPresentationAnchor = unsafe { msg_send![view, window] };

    unsafe { Retained::retain(pointer) }.ok_or_else(|| "the app has no window".to_string())
}

fn start(window: Retained<ASPresentationAnchor>, url: &str, scheme: &str, send: mpsc::Sender<Answer>) -> Result<(), String> {
    let mtm = MainThreadMarker::new().ok_or("the sign-in must start on the main thread")?;

    let page = NSURL::URLWithString(&NSString::from_str(url)).ok_or("the sign-in address is not valid")?;

    // The system calls this one time: with the address that came back, or with an error
    // when the person closed the window.
    let done = RcBlock::new(move |back: *mut NSURL, _error: *mut NSError| {
        let address = unsafe { back.as_ref() }.and_then(|url| url.absoluteString()).map(|text| text.to_string());

        let _ = send.send(Ok(address));
    });

    // The newer form of this call needs macOS 14.4 or iOS 17.4. This one works on every system that the app supports.
    #[allow(deprecated)]
    let session = unsafe {
        ASWebAuthenticationSession::initWithURL_callbackURLScheme_completionHandler(
            ASWebAuthenticationSession::alloc(),
            &page,
            Some(&NSString::from_str(scheme)),
            RcBlock::as_ptr(&done),
        )
    };

    let anchor = Anchor::new(mtm, window);

    unsafe {
        session.setPresentationContextProvider(Some(ProtocolObject::from_ref(&*anchor)));

        // The window uses the accounts that the person already has in their browser.
        session.setPrefersEphemeralWebBrowserSession(false);
    }

    // The app holds the session before it starts: the system can ask for the anchor, or
    // answer, inside `start`. An older session that never ended is let go here.
    let old = LIVE.with(|live| live.replace(Some((session.clone(), anchor))));

    drop(old);

    if !unsafe { session.start() } {
        LIVE.with(|live| live.replace(None));

        return Err("the sign-in window did not open. If this device limits websites (Screen Time), allow the sign-in page and try again".into());
    }

    Ok(())
}

/// panic_text gives the message of a panic, for an error that the person can read.
fn panic_text(panic: &Box<dyn std::any::Any + Send>) -> String {
    if let Some(text) = panic.downcast_ref::<&str>() {
        return (*text).to_string();
    }

    if let Some(text) = panic.downcast_ref::<String>() {
        return text.clone();
    }

    "unknown error".to_string()
}
