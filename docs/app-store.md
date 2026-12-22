# The App Store

What Apple asks of Conta Gorda on the iPhone, and where each thing stands. The app is in
`apps/native`, with the identifier `com.contagorda.mobile`. The numbers in brackets are the
App Review Guidelines, read on 2026-12-21.

P1 stops the review or the upload. P2 is a likely rejection. P3 is worth doing.

## To do

### In the code

- [ ] **P2 Sign in with Apple is not revoked when an account is deleted.** Apple asks for its
      token to be revoked. This is work in Clowk, and it helps Bitspeak too.
- [ ] **P3 The title of the sign-in page is in English** even when the phone is in Portuguese.
      This is work in Clowk.

### In production

- [ ] **P1 A way in for the reviewer** (2.1). The live sign-in has Google, Apple, GitHub and a
      link by email, and a reviewer can not read our email. Turn on the password in the Clowk
      instance, and make one account with some months of rows in it.
- [ ] **P1 Delete one test account from the app,** from the start to the end, and see that it is
      gone from Conta Gorda and from Clowk.

### In App Store Connect

- [ ] **P1 App Privacy** and the price (free). Only on the website. The answers are below.
- [ ] **P1 The build** 1.0.0, chosen on the page of the version, and the copyright.
- [ ] **P1 The contact and the notes for the reviewer.** The notes are below.
- [ ] **P3 Screenshots for the iPhone Duo,** from April 2027, for an app built with the SDK of
      iOS 27.1 or later.
- [ ] **P2 The kind of developer account.** Services in finance "should be submitted by a legal
      entity" (5.1.1 (ix)). Conta Gorda is a notebook of expenses: it moves no money and
      connects to no bank. The notes for the reviewer say so first.
- [ ] **P2 The trader status,** if the app is for sale in the European Union. Only Brazil avoids
      the question for the first version.

## Done

| What Apple asks | Where |
|---|---|
| Sign in with Apple next to Google (4.8) | the live Clowk instance |
| Sign-in in the sheet of the system, not in a web view | `src-tauri/src/auth_native.rs` |
| Deletion of the account inside the app (5.1.1 (v)) | `ProfileButton.tsx`, `User::Delete`, in production since 2026-12-21 |
| More than a site in a box (4.2) | Face ID, haptics, Keychain, screens inside the bundle |
| Links to the privacy policy, the terms and the help | the foot of the profile menu, `src/lib/site.ts` |
| A privacy policy that names the data, who sees it and how to delete it | `apps/lp/app/privacy` |
| Links open in Safari, for our two sites only | `capabilities/default.json` |
| The app record and its own key of App Store Connect | `apps/native/.env.release`; the `.p8` file stays out of the repository |
| The texts, the addresses, the category and the screenshots | `make ios:store`, from `docs/app-store/pt-BR.md` |
| The age rating says no to "unrestricted web access" | `scripts/store.mjs` |
| Version 1.0.0 in TestFlight | sent on 2026-12-21, build 2612212231 |
| The privacy manifest | `gen/apple/contagorda_iOS/PrivacyInfo.xcprivacy` |
| "No special encryption": only HTTPS | `ITSAppUsesNonExemptEncryption` in `Info.plist` |
| The reason for Face ID, in Portuguese | `NSFaceIDUsageDescription` in `Info.plist` |
| An icon of 1024 px with no transparency | `scripts/icon.sh` |
| iPhone only, portrait only | `TARGETED_DEVICE_FAMILY`, `Info.plist` |
| Built with Xcode 26 or later | Xcode 27.3 |
| No payment in the app, so no in-app purchase (3.1.1) | nothing is for sale |

## TestFlight first

TestFlight needs only a part of this list: the app record, the key, and `make ios:release`.
People of the team in App Store Connect get the build with no review. A public link, or people
outside of the team, need a short review by Apple, and then the login for the reviewer too.

## The answers for App Store Connect

**App Privacy.** The same facts as the privacy manifest and the privacy page. Nothing is used
to track, every item is linked to the person, and the use is always "App Functionality".

| Data | Apple's name |
|---|---|
| Name | Contact Info, Name |
| Email address | Contact Info, Email Address |
| The id of the account | Identifiers, User ID |
| Accounts, categories and transactions | Financial Info, Other Financial Info |
| IP address and kind of device of each sign-in, kept by Clowk | Other Data, Other Data Types |

**Age rating.** No violence, no gambling, no open web access, no messages between people. A
space is shared only by an invite link, with people the owner chose.

**Notes for the reviewer** (in English, because Apple reads them):

> Conta Gorda is a personal expense notebook in Portuguese. People type their own income and
> bills. The app does not move money, does not connect to any bank, and gives no financial
> advice.
>
> Sign in: tap "Já tenho uma conta", then use the email and password above.
>
> Delete the account: tap the picture at the top left, Perfil, Excluir conta.
>
> Face ID: tap the picture, Preferências, Biometria. It is off until the person turns it on.

## Build and upload

```sh
make ios:release          # builds the .ipa, signed for the App Store, then asks to send it
make ios:upload           # sends the last build, when the answer was no
make ios:store            # shows what is different in the store page; YES=1 sends it
```

The build shows in TestFlight some minutes later. Test it there before the review.
