# No Guesswork Events: iOS shell (Capacitor 8)

The app bundles the HostV2 build (`webDir: www`) and never loads a website
(`server.url` is not set; `test/appShell.test.mjs` fails if it is). Bundle id
`com.noguessworksystems.events`.

The web build is not affected: iOS differences are behind
`src/lib/nativeBuild.js`, which `hostv2/vite.config.js` sets to false and
`vite.config.mjs` here sets to true.

## What differs in the app

- NATIVE_PASS_MODE `none`: no price, purchase link or website-purchase mention.
  Pass features are locked, including for a pass bought on the web
  (docs/audits/2026-11-05_NATIVE_STORE_POLICY_AND_SUBMISSION_PACKET.md, iOS `none`).
- Sign-in tokens live in the Keychain. An unsigned simulator build has no
  Keychain entitlement and keeps the session in memory only.
- `<a download>` files go to the share sheet. Print buttons are hidden.

## Build

    npm ci && npm test && npm run build:web && npx cap sync ios
    xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator \
      -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build

The HostV2 dependencies (`hostv2/`, `npm ci`) must be installed first.

## TestFlight (internal testers)

    NGW_NATIVE_CHANNEL=beta \
    REACT_APP_NATIVE_API_BASE_URL=https://…  REACT_APP_NATIVE_SUPABASE_URL=https://… \
    REACT_APP_NATIVE_SUPABASE_ANON_KEY=…     REACT_APP_PUBLIC_APP_URL=https://…/hostv2/ \
    npm run build:web && npx cap sync ios

Then archive and upload from Xcode. A `store` channel build is still refused.
The backend already allows `capacitor://localhost`. Supabase must list
`com.noguessworksystems.events://auth-callback` as a redirect URL.
