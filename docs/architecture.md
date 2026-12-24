# Architecture
```mermaid
flowchart LR
  Browser -->|same origin JSON| Next[Next.js on Amplify Gen 3]
  Next -->|server session| Auth[Amplify Auth]
  Next -->|db-js| PG[(Amplify PostgreSQL)]
  Next -->|members only, optional| Test[Paystack test checkout]
  Test -->|signed callback| Next
  Next --> Demo[Simulated ID and settlement]
  CLI[Gen 3 CLI] -->|versioned migrations| PG
```
The diagram describes the deployment target. Docker and Mailpit implement the local backend and email path. An opaque demo cookie selects a private seeded market. Verified accounts share a separate market and can provide services or purchase them. Browser coordinates are mapped locally to the closest supported district. A user can also select one manually. Leaflet displays the viewer position locally after consent. Workers can use the district centre or publish a service point rounded to two decimals before upload. The server validates the selected district and rounds again. Worker coordinates are stored in the existing profile JSON. Demonstration pins use fictional positions. Distance is approximate and straight-line.

The map requests tiles directly from OpenStreetMap. This discloses IP address, referring origin and the viewed map area to the tile provider. It does not send the viewer GPS fix as an API parameter. Keep visible attribution and follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). Do not prefetch, bulk download or rely on this service for guaranteed availability. For higher traffic obtain an appropriate tile service. List discovery works independently of tiles.

The notification menu derives the latest relevant update for each booking and stores read markers in local browser storage by participant. The gig timeline retains all entries and formats timestamps in the viewer’s timezone. No new AWS services are required.

The server locks the market, recovers due work, checks the actor, applies a transition and writes records atomically. The browser interpolates elapsed time and refreshes every 25 seconds when visible and recently active. Polls pause after two minutes of inactivity and resume after interaction. A suspended browser cannot extend the funded period. This deliberately trades throughput for correctness at demo scale.
