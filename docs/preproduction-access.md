# Preproduction access

Staging access is restricted at the application and API layers. Firebase Auth self-service signup stays disabled; test accounts are provisioned by an administrator.

The initial allowlist contains `alexandre.ranson@gmail.com`. To add testers such as Cécilia, Douglas, or Creator Pilots, append their lowercase email addresses as comma-separated entries to both `VITE_STAGING_ALLOWED_EMAILS` in the ignored local file `.env.staging.local` and `VUVIO_STAGING_ALLOWED_EMAILS` in `functions/.env.vuvio-staging-2026`. This short list is the staging tester roster; never add passwords or tokens to it. Provision each matching Auth user in `vuvio-staging-2026`, then rebuild and deploy the staging Hosting and API targets. The API also requires a verified ID token whose email is on its allowlist. Cloudflare webhook requests remain protected by their signature check.

The Auth signup restriction is enforced by Firebase, so changing the frontend list alone does not create an account or allow a new registration.
