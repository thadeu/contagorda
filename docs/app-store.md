# The App Store

What Apple asks of Conta Gorda on the iPhone, and where each thing stands. The app is in
`apps/native`, with the identifier `com.contagorda.mobile`. The numbers in brackets are the
App Review Guidelines, read on 2026-12-21.

P1 stops the review or the upload. P2 is a likely rejection. P3 is worth doing.

## To do

### In the code

- [ ] **P1 Links to the privacy policy and the terms, inside the app** (5.1.1 (i)). The policy
      must be in App Store Connect and also easy to reach in the app. Today no screen has it.
- [ ] **P1 A privacy policy that says what the app does** (5.1.1 (i)).
      `apps/lp/app/privacy/page.tsx` exists, but it does not:
  - name the data: name, email, photo, account id, and the transactions a person types;
  - say that the members of a shared space see each other's name, email and rows;
  - name the kind of service that handles the sign-in and the hosting;
  - say how long data is kept, backups included, and that the account can be deleted in
    the app (Perfil, Excluir conta), with what stays in a shared space.
- [ ] **P2 The terms say that Finanças and Pay share one sign-in.** They do not: each has its own
      Clowk instance. A reviewer who reads it can ask what deleting the account does to Pay.
- [ ] **P2 Links that leave the app do nothing.** The shell has no way to open the browser, so
      "Secured by Clowk.in" is dead, and the links of the first item would be too.
- [ ] **P2 Sign in with Apple is not revoked when an account is deleted.** Apple asks for its
      token to be revoked. This is work in Clowk, and it helps Bitspeak too.
- [ ] **P3 The sign-in page is in English** and the app is in Portuguese. Clowk has the
      translation.
- [ ] **P3 A support page.** The store asks for a support address, and `contagorda.com/support`
      is a 404. The landing page works for the first version if it shows the contact email.

### In production

- [ ] **P1 A way in for the reviewer** (2.1). The live sign-in has Google, Apple, GitHub and a
      link by email, and a reviewer can not read our email. Turn on the password in the Clowk
      instance, and make one account with some months of rows in it.
- [ ] **P1 Delete one test account from the app,** from the start to the end, and see that it is
      gone from Conta Gorda and from Clowk.

### In App Store Connect

- [ ] **P1 The app record** with the identifier `com.contagorda.mobile`, and the name.
- [ ] **P1 The key** (role App Manager), in `apps/native/.env.release`. `make ios:release` stops
      without it.
- [ ] **P1 App Privacy,** the age rating, the category (Finance) and the price. Answers below.
- [ ] **P1 Screenshots,** made with invented data and never a real account. At least one set for
      the large iPhone: 1320 x 2868, 1290 x 2796 or 1260 x 2736. From April 2027, an app built
      with the SDK of iOS 27.1 or later also needs a set for the iPhone Duo.
- [ ] **P1 The texts:** name (30), subtitle (30), keywords (100), description, support address,
      privacy address (`https://contagorda.com/privacy/`), copyright.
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
| The privacy manifest | `gen/apple/contagorda_iOS/PrivacyInfo.xcprivacy` |
| "No special encryption": only HTTPS | `ITSAppUsesNonExemptEncryption` in `Info.plist` |
| The reason for Face ID, in Portuguese | `NSFaceIDUsageDescription` in `Info.plist` |
| An icon of 1024 px with no transparency | `scripts/icon.sh` |
| iPhone only, portrait only | `TARGETED_DEVICE_FAMILY`, `Info.plist` |
| Built with Xcode 26 or later | Xcode 27.3 |
| No payment in the app, so no in-app purchase (3.1.1) | nothing is for sale |

## The answers for App Store Connect

**App Privacy.** The same facts as the privacy manifest and the privacy page. Nothing is used
to track, every item is linked to the person, and the use is always "App Functionality".

| Data | Apple's name |
|---|---|
| Name | Contact Info, Name |
| Email address | Contact Info, Email Address |
| The id of the account | Identifiers, User ID |
| Accounts, categories and transactions | Financial Info, Other Financial Info |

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
```

The build shows in TestFlight some minutes later. Test it there before the review.
