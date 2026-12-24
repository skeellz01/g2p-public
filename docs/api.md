# API
POST /api accepts JSON with header x-g2p set to 1. Account actions are Register, Login, Forgot, Reset and Logout. Marketplace actions require a UUID request, action, optional id and data. The demo actor selector as only affects the isolated visitor space. Read returns View in src/model.ts. Unknown or invalid actions fail with 400 or 409. Refresh after a conflict. Requests can return 429 or 503.

Profile, Verify, Available and Offline control a listing. Book takes a provider id, task, address, maximum hours, hourly offer and expected hourly and transport prices in whole naira. Recorded money is in kobo. A worker can Accept or Decline within 30 minutes. The customer has 15 minutes to Fund. Depart, Arrive and Request start precede customer Confirm start. Either participant can Finish. Cancellation after worker departure charges travel only when initiated by the customer. Review, Dispute and Withdraw are constrained by role and receipt state.

POST /api/paystack is disabled by default. With both server test settings present, member funding opens [test checkout](https://paystack.com/docs/api/transaction/). The endpoint checks [Paystack signatures](https://paystack.com/docs/payments/webhooks/), timestamp, verified test status, amount, reference and currency before posting once. No legacy header fallback. External checkout expiry, late payment reconciliation and processor refunds remain unverified or unimplemented. Keep this off for judging.

## Conversations and settlement

Thread and Post use a booking id. Pass after and seen sequence numbers in data, defaulting to zero. Post also takes body, optional base64 JPEG photo and category message or evidence. Reuse the same request UUID for retries. Pages contain at most 50 posts. Block, Unblock and Report target the other person, Mute and Unmute target the booking, and Previews takes a boolean.

Counter takes rate in whole naira and the last offer version, also required for subsequent Accept or Decline. Extend requests one extra hour. Accept extension, Reject extension and Cancel extension take the current extension id. Top up and Cash out take integer kobo. Withdraw takes the eligible gig id. Confirm payout or Cancel payout uses the queued transaction id.

Dispute takes a reason and details. Respond takes text. Propose refund takes integer kobo up to the remaining charge. Only the other participant can Accept resolution or Reject resolution with the current proposal id. Escalate removes pending terms. Only the opener can Close case without a refund.
