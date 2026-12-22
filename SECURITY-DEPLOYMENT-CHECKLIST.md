# Security Deployment Checklist

- Deploy firestore.rules before releasing V17.
- In Firebase Authentication, keep only required providers enabled and restrict authorized domains.
- In Google Cloud, restrict the Firebase web API key to the production domains and required APIs.
- Register Firebase App Check with reCAPTCHA Enterprise, monitor first, then enforce for Firestore.
- Confirm every allowedEmails document ID is the exact lowercase Google account email.
- Move embedded property and route data to authenticated tenant-scoped Firestore before selling the product.
- V18.4: route, address and permit data moved out of the public files into Firestore `routeData` (approved reps only). Done Dec 22. To refresh the data later, sign in as the owner and load the private route data JSON file. The repo history was rewritten in V18.5 so old copies are no longer in it.
- Host the production product on a custom domain that can send HTTP CSP, HSTS, Permissions-Policy, Referrer-Policy, and X-Content-Type-Options headers.
- Enable Firebase budget alerts, usage alerts, audit logging, and owner MFA.
- Keep store signing keys, Firebase service-account files, and API secrets out of GitHub.
- Review approved users quarterly and immediately revoke departing users.
