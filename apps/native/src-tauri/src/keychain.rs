//! The saved sign-in, in the Keychain of iOS. The webview keeps its own storage in a plain file
//! of the app, which goes into the backups of the phone. Here the value is encrypted by the
//! system, and it never leaves this device.
//!
//! Only the names of `KEYS` are accepted: the page asks for the session, and not for any item
//! that it can think of.

const KEYS: [&str; 1] = ["clowk_refresh_token"];

/// keychain_get gives the saved value, or nothing when there is none.
#[tauri::command]
pub fn keychain_get(app: tauri::AppHandle, key: String) -> Result<Option<String>, String> {
    known(&key)?;

    store::get(&app.config().identifier, &key)
}

/// keychain_set saves the value, over the one that was there.
#[tauri::command]
pub fn keychain_set(app: tauri::AppHandle, key: String, value: String) -> Result<(), String> {
    known(&key)?;

    store::set(&app.config().identifier, &key, &value)
}

/// keychain_remove takes the value out. It is not an error when there is none.
#[tauri::command]
pub fn keychain_remove(app: tauri::AppHandle, key: String) -> Result<(), String> {
    known(&key)?;

    store::remove(&app.config().identifier, &key)
}

fn known(key: &str) -> Result<(), String> {
    if KEYS.contains(&key) {
        return Ok(());
    }

    Err(format!("the app does not keep {key} in the Keychain"))
}

#[cfg(target_os = "ios")]
mod store {
    use security_framework::access_control::{ProtectionMode, SecAccessControl};
    use security_framework::passwords::{delete_generic_password, generic_password, set_generic_password_options, PasswordOptions};

    /// errSecItemNotFound
    const NOT_FOUND: i32 = -25300;

    pub fn get(service: &str, key: &str) -> Result<Option<String>, String> {
        match generic_password(PasswordOptions::new_generic_password(service, key)) {
            Ok(bytes) => String::from_utf8(bytes).map(Some).map_err(text),
            Err(error) if error.code() == NOT_FOUND => Ok(None),
            Err(error) => Err(text(error)),
        }
    }

    pub fn set(service: &str, key: &str, value: &str) -> Result<(), String> {
        // Taken out first, and not updated: an update can not change how an item is protected.
        remove(service, key)?;

        // Readable from the first unlock after the phone turns on, because iOS can start an app
        // before the person looks at it. "This device only" keeps it out of every backup.
        let protection = SecAccessControl::create_with_protection(Some(ProtectionMode::AccessibleAfterFirstUnlockThisDeviceOnly), 0).map_err(text)?;

        let mut options = PasswordOptions::new_generic_password(service, key);
        options.set_access_control(protection);

        set_generic_password_options(value.as_bytes(), options).map_err(text)
    }

    pub fn remove(service: &str, key: &str) -> Result<(), String> {
        match delete_generic_password(service, key) {
            Err(error) if error.code() != NOT_FOUND => Err(text(error)),
            _ => Ok(()),
        }
    }

    fn text(error: impl std::fmt::Display) -> String {
        error.to_string()
    }
}

#[cfg(not(target_os = "ios"))]
mod store {
    const NONE: &str = "this platform has no Keychain yet";

    pub fn get(_service: &str, _key: &str) -> Result<Option<String>, String> {
        Err(NONE.into())
    }

    pub fn set(_service: &str, _key: &str, _value: &str) -> Result<(), String> {
        Err(NONE.into())
    }

    pub fn remove(_service: &str, _key: &str) -> Result<(), String> {
        Err(NONE.into())
    }
}

#[cfg(test)]
mod tests {
    use super::known;

    #[test]
    fn only_the_session_is_kept() {
        assert!(known("clowk_refresh_token").is_ok());
        assert!(known("another").is_err());
    }
}
