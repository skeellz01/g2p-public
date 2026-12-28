# g2p · Gig to Pay

A web marketplace for customers and independent professionals in Nigeria. Find help on a street map or in a list by district or browser location, agree an hourly rate and a spending cap, fund a simulated booking, then follow the same job through travel, start confirmation, receipt and earnings. Demo visitors can try both roles without signing up.

## License

The original g2p code is licensed under the [GNU Affero General Public License version 3 only](LICENSE) (`AGPL-3.0-only`). Third-party dependencies and assets retain their respective licenses.

If you modify g2p and let people interact with your version over a network, prominently offer those users free access to the corresponding source for that version. See section 13 of the license.

## Run locally

Use Node 24, npm, a running Docker engine and an AWS CLI v2 that passes `aws amplifygen3 help`. Verified with CLI 2.44.8. Read AGENTS.md for development.

```sh
npm ci
aws amplifygen3 local run
```

Open the frontend URL printed by the CLI. It starts Docker, applies pending migrations, supplies AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY to Next.js and opens local email in Mailpit. No secrets or AWS account required for the isolated demo. Never put credentials in the repository. Optional Paystack test variables are documented in .env.example. Keep both unset for judging.

Follow the [two-role walkthrough](docs/demo-guide.md). Sign in or register from the header to access a separate shared member area. Verify email in Mailpit and create a worker listing under Work. Use two different browser profiles to test signed-in hiring.

## Engineering

Next.js App Router, React, strict TypeScript and Tailwind. The server uses Amplify Gen 3 authentication and the db-js connector to PostgreSQL. See [architecture](docs/architecture.md), [database](docs/database.md), [API](docs/api.md) and [security](docs/security.md). Create changes with `aws amplifygen3 local migration create --description change_name` and apply with `aws amplifygen3 local migration apply`. Never edit applied migrations.

Run `npm run check`, `npm run lint`, `npm test`, `npm run build`, `npm audit` and, with the stack running, `npx playwright test`. See [test prerequisites](docs/testing.md). Follow the [preview guide](docs/deployment.md) and [cost notes](docs/cost-analysis.md) before deploying.

## Release status

[Verified Amplify preview](https://preview-73kh--g2p.amplify.app). No production release or submission yet. Identity checks, disbursements and refunds are simulations. Use fictional job data. Paystack test integration has no external validation. No government ID, bank account collection, arbitrary file uploads, real dispatch, external notifications or staff resolution. Location uses a small district directory and optional coarse service pins. The street map uses Leaflet and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). No street geocoder. Server reads a whole marketplace under a lock. This needs hardening before a large pilot.

## Try a booking with both roles

Open Messages to chat about the sample cleaning job. Switch the demo role to Amaka to reply or withdraw eligible earnings in Wallet. Use only fictional information and synthetic photos. Two signed-in accounts can also message each other on their shared bookings.

For a new gig, try a flexible rate, agree a counteroffer and fund it. For extra time, top up the customer’s wallet before accepting the other person’s extension. After finishing, use Dispute within 48 hours. Both people see evidence and can propose a refund. Approval by the other person credits the customer’s demo wallet. Escalation records the case and freezes settlement. No staff review or automatic escalation outcome is available.
