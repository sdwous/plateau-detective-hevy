# Plateau Detective — Hevy Labs entry (Best Insight)
Your Hevy log already knows why a lift stalled. Plateau Detective interrogates it
(volume, intensity, frequency, variation age), ranks the likely cause with evidence,
and prescribes exactly ONE change for the next session — so the next 3 sessions test
the hypothesis. Confidence is stated; sparse data says so.
## Run
Open `index.html` (or the GitHub Pages demo). Judge demo data is synthetic and labelled.
Import a Hevy workouts JSON export to analyse real data locally — nothing uploads.
## Hevy integration
- OAuth app via Hevy Developer Portal (developers.hevy.com): users sign in with Hevy,
  app reads workouts (`GET https://api.hevyapp.com/v1/workouts`) — mapping in
  `fromHevyWorkouts()` in app.js, unit-tested.
- Personal API key route needs Hevy Pro, so the entry uses the free OAuth route
  (works for 10 accounts pre-review; judges use their own accounts).
- Set the OAuth client ID after portal app creation; Connect button then starts OAuth.
## Test
`node test.mjs`
## Privacy
Browser-only analysis, no server, no token storage beyond the session, no AI training
on user data. Not medical advice.
