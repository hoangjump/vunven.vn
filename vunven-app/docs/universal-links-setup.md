## Universal Link setup for `https://vunven.vn/s/*`

### iOS app

- App target entitlement already includes:
  - `applinks:vunven.vn`
- Team ID:
  - `7VAZBV4966`
- Bundle ID:
  - `byvanhoang.com.vunven`

### Backend / domain

Deploy the file `apple-app-site-association` with **no `.json` extension** to either:

- `https://vunven.vn/.well-known/apple-app-site-association`
- or `https://vunven.vn/apple-app-site-association`

Requirements:

- content type should be `application/json`
- file must be served over HTTPS
- no redirect on the AASA file itself

Recommended content:

```json
{
  "applinks": {
    "apps": [],
    "details": [
      {
        "appID": "7VAZBV4966.byvanhoang.com.vunven",
        "paths": [
          "/s/*"
        ]
      }
    ]
  }
}
```

### Xcode / signing

After changing associated domains:

1. Open target `vunven`
2. Go to `Signing & Capabilities`
3. Verify `Associated Domains` exists
4. Verify `applinks:vunven.vn` is present
5. Let Xcode refresh the provisioning profile

### Notes

- Share Extension does not need `Associated Domains` for the app to receive Universal Links.
- Universal Links improve the chance of system handoff to the app, but Share Extension to app auto-launch is still best-effort under iOS host policy.
- The app already handles incoming `/s/*` links through the deep-link router.
