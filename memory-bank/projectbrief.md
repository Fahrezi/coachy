# Project Brief

Running Coach App: local-first PWA that helps a beginner runner train for a marathon.

- Owner/first user: beginner runner. Half marathon 2:22:22 (Aug 2026). Goal sub-4:00
  marathon June 2027. Runs weekends only: Sat quality, Sun long. Strength 2-3 weekdays.
  Garmin device.
- Core promise: monitor training, generate dynamic plans from templates, review sessions,
  give rule-based advice, and keep working offline.
- M1 Monitor MVP: single device, local only, no cloud, no AI.
- M2 Accounts/cloud: Google login, user-owned Drive sync, calendar, optional Strava,
  security, deploy.
- M3 AI coach: self-hosted VPS model adjusts upcoming training from check-ins with
  windowed context and strict guardrails.

Training data never reaches owner's server in M1/M2. Server stores only `users`,
`sessions`, `public_templates` in D1. M3 sends snapshots in memory only, opt-in.
