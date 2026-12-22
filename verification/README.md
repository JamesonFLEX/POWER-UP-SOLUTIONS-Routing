# Power Up Solutions Routing V18 | Lincoln verification

**Snapshot:** December 10, 2025 through December 9, 2026 (Pacific), inclusive. This is a private review build based on V17. It has not been pushed to GitHub Pages or applied to Firebase.

## What is in Lincoln

- **882 route homes.** These are unique eligible parcels, not a count of all deeds. Multiple listing or sales records for one parcel are reduced to the latest qualifying sale for routing.
- **34 homes with a City solar-permit match, 848 needing permit review, 0 marked no record.** A permit is not proof that panels are operating. An unsupported, incomplete, stale, or missing portal result never turns green.
- Lincoln has its own city tab, route/day state, sales sources, and output for solar status. Nearby same-street stops stay together when possible with the 20-stop daily limit. Lot size, closing price, or year built are omitted when not verified. A parcel GIS point is not a driveway location; navigation uses the actual full street address.
- Original Rocklin and Stockton route data remain in the build. Lincoln is separated by its market key. Lincoln’s map links are segmented at four stops to honor [Google Maps mobile browser limits](https://developers.google.com/maps/documentation/urls/get-started).

## Sales checks and gaps

1. Parsed **978 candidate records** from available closed-sale sources. Retained only matching dated properties in the selected window. The most recent admitted closing date in the snapshot is **2026-12-07**. A reporting gap is not proof that no homes sold.
2. Matched normalized street addresses to **28,645** records from the Placer County public parcel view without owner or mailing information. Required one parcel, City of Lincoln tax jurisdiction, and a centroid in both the municipal and state city-limit layers. Excluded condo, multifamily, vacant and otherwise nonqualifying parcels rather than relying on postal city or ZIP. County use code 01 includes single-family or halfplex.
3. Used the sold date and floor area displayed on the public closed listing. An MLS listing is not an independent deed, and two sites can share the same feed. Listing prices in list cards were not treated as sale prices. Individual verified listing facts and sources are in the audit; blank values are intentional.
4. The available listings are not all transfers, and off-market sales or delayed records can be missed. Placer County documents a separately ordered [two-year transfer export, assessment master and property characteristics](https://www.placer.ca.gov/DocumentCenter/View/2753/Property-System-File-Downloads-PDF). These were not purchased. Deduping and market-sale classification would still be needed after a lawful acquisition. Do not publish the attached private data or sell a feed without verifying applicable permissions and licenses.

Candidate disposition (counts before deduplication):
- Outside Lincoln jurisdiction (County GIS): 41
- County land use not qualifying single-family/halfplex: 23
- No unique official parcel match: 20
- Listing subtype not eligible: 4
- Repeat parcel/duplicate sale listing: 8

## Solar permit verification

Lincoln’s public Building portal returned 1,272 distinct records using the Solar Residential Streamlined filter; 952 described affirmative PV work with an issued or finaled status. Fully paginated search periods: 2024-07-01 through 2026-12-09. Plus 1 exact-address match from a general residential permit explicitly including PV. Other permit types, older history and any partially read windows may be missing. Unmatched homes stay Needs review.

For broader coverage, request a City export of issued/finaled records over the available history, including streamlined solar, residential building permits with PV bundled in, legacy imports, all PV scope text, situs/APN, status and labeled dates. Only a reliable complete lookup can support a scoped no-record status.

Use the official City of Lincoln [Building portal](https://aca-prod.accela.com/LINCOLNCA/Cap/CapHome.aspx?module=Building&TabName=Home) for manual follow-up by full situs or APN. Lincoln is not the same as the Lincoln postal area. Portal dates and permit status describe the record; do not use a date of application or record update as evidence of completion. Solar and battery storage can be separate or combined. No jurisdiction outside Lincoln is assigned a Lincoln permit verdict.

## Test / release

- For local UI review, serve the app folder over HTTP and open `index.html?v=18&market=lincoln`. The address cards require your existing approved sign-in on a configured origin. No production login or Firestore write was performed as part of this snapshot.
- Run `node --test tests/lincoln.test.cjs` for the local validation fixtures.
- Merge into a review branch before any deploy rather than replacing the repo wholesale. Confirm distribution rights and a non-public data architecture before distributing addresses or permit flags beyond authorized users; a static asset remains downloadable even if the page UI hides it behind a sign-in.
- Existing Firebase rules were not deployed or tested against production. Verify authorization and sign-in separately before production release.

## Sources

- https://services9.arcgis.com/NENkjkswKTzMfG3A/arcgis/rest/services/County_Parcels_-_Public_View/FeatureServer/0
- https://services6.arcgis.com/ojAwglArv2d3JM03/arcgis/rest/services/CityLimit_SOI_July2020/FeatureServer/0
- https://services3.arcgis.com/uknczv4rpevve42E/ArcGIS/rest/services/California_Cities_and_Identifiers_Blue_Version_view/FeatureServer/2
- https://aca-prod.accela.com/LINCOLNCA/Cap/CapHome.aspx?module=Building&TabName=Home
- https://www.ownplacer.com/lincoln-ca-homes-sold-recently.php
