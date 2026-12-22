//! The native shell of Conta Gorda. The screens are the PWA build (`apps/pwa/dist`), inside
//! the bundle: the app opens with no network, and only the data comes from the API.

mod auth;
#[cfg(any(target_os = "macos", target_os = "ios"))]
mod auth_native;
mod keychain;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        // A link with target="_blank" opens in the browser. Without it, a tap does nothing.
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            auth::auth_native,
            auth::auth_cancel,
            keychain::keychain_get,
            keychain::keychain_set,
            keychain::keychain_remove
        ]);

    #[cfg(mobile)]
    let builder = builder.plugin(tauri_plugin_biometric::init()).plugin(tauri_plugin_haptics::init());

    #[cfg(target_os = "ios")]
    let builder = builder.setup(|app| {
        ios_window(app)?;

        Ok(())
    });

    builder
        .run(tauri::generate_context!())
        .expect("error while running Conta Gorda");
}

/// ios_window makes the window here and not in `tauri.ios.conf.json`, because only the
/// builder can remove the bar that iOS puts over the keyboard (two arrows and a check mark).
/// The forms have their own buttons, and the bar takes a row of a small screen.
#[cfg(target_os = "ios")]
fn ios_window(app: &mut tauri::App) -> tauri::Result<()> {
    let config = app.config().app.windows.first().cloned().unwrap_or_default();

    let window = tauri::WebviewWindowBuilder::from_config(app.handle(), &config)?
        .with_input_accessory_view_builder(|_webview| None)
        .build()?;

    window.with_webview(|webview| hide_top_edge_effect(&webview))
}

/// hide_top_edge_effect turns off the blur that iOS 26 and later put over what scrolls under
/// the clock. It picks its own colour, and showed as a dark band in the light theme. The page
/// draws its own fade there, in the colour of the theme (`tokens.css`, "native app").
#[cfg(target_os = "ios")]
fn hide_top_edge_effect(webview: &tauri::webview::PlatformWebview) {
    use objc2::rc::Retained;
    use objc2::runtime::AnyObject;
    use objc2::{msg_send, sel};

    let view = webview.inner() as *mut AnyObject;

    // Safe: `with_webview` runs this on the main thread, with a WKWebView that is alive, and
    // an older iOS, which has no such effect, is asked first.
    unsafe {
        let scroll: Retained<AnyObject> = msg_send![view, scrollView];
        let has_effect: bool = msg_send![&*scroll, respondsToSelector: sel!(topEdgeEffect)];

        if has_effect {
            let effect: Retained<AnyObject> = msg_send![&*scroll, topEdgeEffect];
            let _: () = msg_send![&*effect, setHidden: true];
        }
    }
}
