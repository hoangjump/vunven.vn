# iOS App Store Upload via GitHub Actions

Workflow: `.github/workflows/ios-appstore.yml`

Use **Actions → iOS App Store Upload → Run workflow**. The workflow archives `vunven-app` scheme `vunven`, exports `VunVen.ipa`, and uploads it to TestFlight. It does not submit for App Review.

## Required GitHub Secrets

- `APPLE_TEAM_ID`: Apple Developer Team ID, currently `7VAZBV4966`.
- `APPSTORE_CONNECT_API_KEY_ID`: App Store Connect API key ID.
- `APPSTORE_CONNECT_API_ISSUER_ID`: App Store Connect issuer ID.
- `APPSTORE_CONNECT_API_KEY_BASE64`: base64 content of the `.p8` API key.
- `APPLE_CERTIFICATE_P12_BASE64`: base64 export of Apple Distribution `.p12`.
- `APPLE_CERTIFICATE_PASSWORD`: password for the `.p12`.
- `CI_KEYCHAIN_PASSWORD`: any strong random password for the temporary CI keychain.
- `APP_PROVISION_PROFILE_BASE64`: base64 App Store provisioning profile for `byvanhoang.com.vunven`.
- `SHARE_PROVISION_PROFILE_BASE64`: base64 App Store provisioning profile for `byvanhoang.com.vunven.share`.

## Local Encoding Commands

```sh
base64 -i AuthKey_XXXXXXXXXX.p8 | pbcopy
base64 -i AppleDistribution.p12 | pbcopy
base64 -i VunVen_AppStore.mobileprovision | pbcopy
base64 -i VunVenShare_AppStore.mobileprovision | pbcopy
```

Paste each copied value into the matching GitHub Secret.

## Apple Requirements

The App Store provisioning profiles must include the capabilities used by the app:

- Push Notifications for `byvanhoang.com.vunven`
- Associated Domains for `applinks:vunven.vn`
- Sign in with Apple
- App Group `group.com.vunven.shared` for both app and share extension

## Trigger

- Manual: GitHub Actions UI.
- Tag: pushing a tag matching `ios-v*` also uploads a TestFlight build.
