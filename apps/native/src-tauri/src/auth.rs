//! The sign-in with Clowk. The PWA sends the browser to the Clowk page and comes back to its
//! own address with `?token=...`. The app has no address that Clowk can send a browser to,
//! so on iOS (and macOS) it opens the sign-in sheet of the system (`auth_native.rs`), which
//! comes back to `contagorda://auth?code=...`. The webview trades that code for the session,
//! with a secret that never left the app (PKCE).

/// auth_native opens the sign-in sheet of the system and waits for the address that comes
/// back with `scheme`. It gives nothing when the person closes the sheet.
#[tauri::command]
pub async fn auth_native(app: tauri::AppHandle, url: String, scheme: String) -> Result<Option<String>, String> {
    if !url.starts_with("https://") {
        return Err("the sign-in page must be an https address".into());
    }

    #[cfg(any(target_os = "macos", target_os = "ios"))]
    return crate::auth_native::session(app, url, scheme).await;

    #[cfg(not(any(target_os = "macos", target_os = "ios")))]
    {
        let _ = (app, scheme);

        Err("this platform has no sign-in sheet yet".into())
    }
}

/// auth_cancel closes a sign-in sheet that is open.
#[tauri::command]
pub fn auth_cancel(app: tauri::AppHandle) {
    #[cfg(any(target_os = "macos", target_os = "ios"))]
    crate::auth_native::cancel(&app);

    #[cfg(not(any(target_os = "macos", target_os = "ios")))]
    let _ = app;
}
