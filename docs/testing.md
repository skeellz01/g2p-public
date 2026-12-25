# Testing
Run npm ci on Node 24 followed by npm run lint, npm run check, npm test, npm audit and npm run build. The quality workflow applies these checks to pushes and pull requests. Use a separate terminal with aws amplifygen3 local run. The Playwright suite expects Chrome, localhost ports 3000 and 3001, and Mailpit 8025. Run npx playwright test. It creates fictional local accounts and checks unverified login denial, email confirmation, sign-in and sign-out, cross-session isolation, concurrent transitions, worker activation, funding, start confirmation, timer recovery, refund and gross earnings.

Before release also verify reset links, browser keyboard focus and contrast, multiple browsers, live preview session cookies, concurrent users at expected capacity, test provider callbacks and outage recovery. Unit tests use explicit timestamps for deadlines instead of changing the device clock.

For the deployed preview run only the isolated demo, map, feature and access tests. Keep Mailpit and simulated clock checks local.

```sh
G2P_PREVIEW_URL=https://preview-73kh--g2p.amplify.app npx playwright test tests/demo.spec.ts tests/discovery.spec.ts tests/access.spec.ts tests/features.spec.ts tests/workspace.spec.ts tests/forms.spec.ts tests/explore.spec.ts tests/loading.spec.ts --workers=1
```

Use one worker for the live preview. Running many tests in parallel behind one IP may hit the 100 requests per minute limit. If a test returns 429, wait for the next minute and rerun the affected test. The feature suite checks a conversation across tabs, read receipts, attachment handling, outsider denial, blocked sends, idempotency, wallet amounts, cash-out cancellation, exports, extensions, settlement approvals and queued payouts.


Run `npx playwright test tests/loading.spec.ts --workers=1` to delay initial and role reads, chat history, a background refresh and an availability update. The suite checks layout at 320, 390 and 1360 CSS pixels, reduced motion, a foreground action during refresh and recovery from a simulated 503. Screenshots stay in the ignored .local-tools directory.
