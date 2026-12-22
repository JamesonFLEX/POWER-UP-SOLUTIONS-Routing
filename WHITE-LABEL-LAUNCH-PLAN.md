# FieldRoutes White-Label Launch Plan

## Product model

Build one multi-tenant product named FieldRoutes rather than publishing a separate near-identical app for every customer. Each organization receives its own branding, users, territories, data sources, scoring rules, and billing plan from tenant configuration. This model is easier to secure and maintain, and it avoids Apple's commercial-template rejection risk.

## Production architecture

- Front end: responsive PWA plus Capacitor native shell for iOS and Android.
- Identity: Firebase Authentication with organization membership and role claims.
- Data: Firestore collections scoped by tenant ID. Property and permit records must move out of public JavaScript files.
- Security: Firestore tenant rules, Firebase App Check, rate limits, audit logs, CSP headers, encrypted transport, least-privilege admin roles, and automated dependency scanning.
- Automation: scheduled property-sale and permit refresh jobs with source timestamps, error alerts, and an approval queue.
- Billing: Stripe subscriptions on the web. Confirm app-store billing requirements before offering purchases inside native apps.

## Store release path

### Google Play

1. Keep the PWA installable, offline-capable, fast, and hosted on a permanent custom domain.
2. Create the Android package with Bubblewrap or PWABuilder as a Trusted Web Activity.
3. Add the Play signing certificate to /.well-known/assetlinks.json.
4. Complete Data Safety, privacy policy, screenshots, feature graphic, support contact, content rating, and closed testing.
5. Publish an Android App Bundle and test Google sign-in, Maps handoff, offline mode, and updates on physical devices.

### Apple App Store

1. Use Capacitor with WKWebView and add native value beyond a website wrapper: secure biometrics, native geolocation, push alerts, background sync, share sheet, and offline route packs.
2. Provide an App Review demo account or approved demo mode.
3. Add in-app account and organization management, including deletion where applicable.
4. Prepare privacy labels, privacy policy, support URL, screenshots, app description, and review notes.
5. Test on current iPhone and iPad hardware before TestFlight and App Review.

## Commercial packaging

- Starter: one territory, three users, weekly data refresh.
- Growth: multiple territories, team dashboard, daily refresh, CSV import/export, custom scoring.
- Enterprise: SSO, API access, audit logs, custom sources, SLA, and dedicated onboarding.
- Charge an onboarding fee for data-source setup and branding, plus recurring per-organization and per-seat pricing.

## Required next milestones

1. Move route/property data into tenant-scoped Firestore collections.
2. Create the owner console for branding, territories, users, roles, and imports.
3. Add App Check and production security headers on a custom domain.
4. Build Capacitor iOS and Android shells with native features.
5. Run a private beta with Power Up Solutions and one unrelated company before store submission.
