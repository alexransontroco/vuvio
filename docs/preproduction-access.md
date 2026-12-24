# Preproduction access

Staging uses the same Guest Access model as the application: visitors can browse public pages, public profiles, events, and public lives without an account. Email/password sign-up and sign-in are enabled for actions that require a user, including creating a live, messaging, and editing a profile. No tester email allowlist is used.

The API allows only the explicitly public read, guest event registration/cancellation, invitation preview/application, anonymous stream analytics, and signed Cloudflare webhook routes without a Firebase token. Other API requests require a valid Firebase ID token, and handlers retain their existing owner, workspace, and admin checks. Cloudflare diagnostics and product image processing remain admin-only. Public POSTs have an in-memory per-IP limit (30/minute; pilot applications 5/hour). Firestore and Storage rules are unchanged.

To add or remove a tester, provision or disable that account in the isolated Firebase Auth project `vuvio-staging-2026`. Do not add tester emails, passwords, or tokens to application environment files or Git. Google sign-in remains disabled until a staging OAuth provider is configured.
