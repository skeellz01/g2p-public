# Findings and targets
|Feature|Reference and dependency|Priority and adaptation|Risk|
|---|---|---|---|
|Accounts|JWT and session checks implemented|P0 Amplify email with optional worker profile|Verification delivery|
|Discovery|Spatial DB, coarse position, four-hour expiry implemented|P0 Leaflet, viewer location, coarse service pins, grouped selection and filtered list|Limited coverage|
|Tasks and offers|Private pin, counteroffer, occupancy and deadlines implemented|P0 direct offers and versioned counteroffers|Concurrent acceptance|
|Work|Funded travel, dual start, either stop, extension and cap implemented|P0 transactional timer, cap and mutually approved hourly extensions|Recovery on next access|
|Funds|Ledger, Flutterwave and manual withdrawal review coded, live gates open|P0 simulated deposits, reserve, release, queued withdrawals, 12% earnings fee and statements|No live processor or automatic payout|
|Identity|Deferred provider gates|P1 simulated screening|No actual trust assertion|
|Trust|Reviews, blocks, evidence and staff resolution implemented|P1 feedback, blocking, private reports, 48h complaint intake, evidence, escalation and agreed refunds|No staff UI|
|Communications|Chat, sockets and outbox present|P1 booking threads, photos, read receipts, mute controls and grouped notifications|Polling latency|
