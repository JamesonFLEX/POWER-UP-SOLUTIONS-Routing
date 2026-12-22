# Lincoln route snapshot (V18)

This update adds Lincoln as a third city without altering the Rocklin or Stockton property arrays, Firebase project, or Firestore rules. Open the Lincoln button or `index.html?v=18&market=lincoln`. The PWA also provides a Lincoln home-screen shortcut. The first deployment of V18 should be tested in Chrome separately from any older install. The test data is never bundled into the actual Lincoln data file.

## Data contract

Since V18.4 the Lincoln data is not stored in this repo. It is loaded into Firestore `routeData` (dataset `lincoln`) by the owner from the app, as JSON `{rocklin, stockton, lincoln}` where `lincoln` is the object below.

- `windowStart` and `windowEnd`: inclusive ISO dates. The requested snapshot period is December 10, 2025 through December 9, 2026.
- `coverage`: plain-language description of confirmed coverage, limitations, source freshness and any gaps.
- `permitSource`: City of Lincoln official permit search or permit information URL, never a county portal used as a proxy for City records.
- `homes`: one source-backed Lincoln closed-sale row per home. Required: `address`, `city:"Lincoln"`, `city_boundary_verified:true`, `zip`, `sold`, `sale_source_url` (HTTPS). Use a source document or listing with the closed sale, not a pending listing. Lincoln postal addresses alone do not establish City jurisdiction. Excluded housing types include condominiums, apartments, multifamily, vacant land and nondetached/uncertain formats detected by the loader.
- Optional: `price`, `sale_secondary_url`, `latitude`, `longitude`, `apn`, `property_type`, `year_built`, `bedrooms`, `bathrooms`, `living_sqft`, `lot_sqft`, `official_match`, and `characteristics_source`. Leave unknown values blank or `null`. A source-backed Lincoln address without verified coordinates is retained as an address-only list, without a directions or dynamic-start button.
- Store house keys as normalized postal addresses prefixed with Lincoln and suffixed with ZIP. Do not copy the legacy cities' stored route IDs into Lincoln. Multiple listing events for a home resolve to its most recent qualifying sale.

## Permit evidence policy

- `found`: require `permit_verified:true`, `permit_checked` ISO date, a Lincoln City or City Accela `permit_source_url`, and at least one substantiated `permit_records` item with an ID (`permit_number`). Supply `type`, `subtype`, `record_date` (portal record/update date), `applied` (only for an explicitly labeled application date), `status`, and an official record `url` when available. A permit being on file does not establish completed installation.
- `none`: in addition to official source, check date and `permit_verified:true`, require `permit_lookup_complete:true`, an empty record array and `permit_source_note` describing the relevant exact APN/address and history scope. No match in an incomplete or blocked portal is **not** this status.
- `review`: insufficient permit proof, lookup unavailable, partial date range, unresolved address/parcel or no official verification. This is the default even if a source row says no records but lacks documentation. It cannot appear in the green/no-record filter.
- Google Solar imagery and roof estimates are not permit checks. Existing Google Solar refresh continues to cover the original market data only. This package does not issue new billable queries, change Firebase or publish to GitHub Pages.

## Checks

`node tests/lincoln.test.cjs` checks ISO window boundaries, City boundary guard, detached type exclusions, duplicate addresses, conservative source handling, all 3 permit categories and address-only retention. Run `node tests/lincoln-ui.test.cjs` for the mocked entry-point flow. The build also passed a 360-pixel headless Chromium check using synthetic fixtures and mocked Firebase/geocoding. Review the data-source audit for snapshot counts before publishing. Verify real account sign-in and team synchronization in your own project context after deployment.
