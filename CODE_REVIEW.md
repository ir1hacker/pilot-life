Pilot Life — Code review and repair notes
High-impact problems found and fixed
Assessment scores were always wrong. The app compared the selected option index with the full options array instead of the correct-answer index. Scoring now compares against the stored answer index; the test suite covers this regression.
Correct answers were heavily biased toward the first option. Options are now independently shuffled for every assessment while keeping the correct answer mapping intact.
Wallet history mixed XP with virtual credits. XP events now have a separate xpHistory ledger. Legacy XP rows are moved out of the wallet ledger when old local/cloud data is normalized.
Assessment retakes could farm unlimited XP. Assessment XP now rewards only improvement over the previous best score in that category.
Missions could be claimed without doing the related learning. Each mission now requires a passing assessment (70% or higher) in its subject before its reward can be claimed.
Aircraft unlocks depended only on XP. Unlock eligibility now checks XP, required subject assessments and required missions.
The wallet bonus could be claimed repeatedly. The career bonus is now one-time per saved profile.
Deleting a completed flight did not remove the XP it granted. Flight entries now store their reward; deletion reverses the associated XP. Legacy completed flights receive a compatible estimated reward during data normalization.
Assessment explanations were not actually visible after completion. The result page now displays the chosen answer, correct answer and explanation for every question.
Cloud persistence was described but not connected. Signed-in users now load and save their private profile payload through pilot_life_data; saves are debounced and there is an online reconnect retry. Guest mode remains local.
The prior backup import accepted arbitrary object shapes. Imports are size-limited and normalized; malformed records and invalid values are filtered before use.
Flight log validation was weak. Routes now require distinct four-letter ICAO-format codes (the app does not yet verify them against a complete airport database); completed flights need a positive duration and cannot be dated in the future; duplicate flight number/route/date entries are blocked.
Theme preference was not included in profile data. Theme changes now save with the profile and restore from local preference/profile data.
Guest users had no in-app route back to cloud sign-in. Profile now offers a sign-in/create-account route and warns users to export guest data first.
Duplicate root-level source copies were stale/confusing. The unused root main.jsx and style.css copies were removed; index.html correctly loads src/main.jsx.
Unused dependencies were present. Unused charting and React-plugin dependencies were removed, reducing install and bundle overhead.
Offline flight deletion could be undone by reconnect merge. Deleted flight IDs are now kept as tombstones and excluded when local and cloud event histories are merged.
Automated checks completed
npm test: 17 tests passed, 0 failed.
JSX/JavaScript syntax diagnostics: 0 across the application, domain helpers, question bank and test files.
CSS parsing: passed.
Question bank integrity: 61 unique questions, six subjects, four options per question, valid correct-answer index and a non-empty explanation for every question.
Package JSON parsed successfully.
Important verification limitation
A complete Vite production build and live Supabase round-trip were not verified here. Installing npm dependencies failed because the npm registry could not be reached (EAI_AGAIN). The code therefore passed source syntax and independent domain tests, but it has not been browser-tested or production-built in this environment.
Features still not implemented in this bundle
The question bank is 61, not the earlier requested 300 questions.
No live SimBrief API/OFP integration.
No Aerofly simulator telemetry/import integration.
No full airline contracts, route bidding, hiring or salary system.
Cloud saves are loaded on sign-in/session start and saved after edits. They are not real-time collaborative sync; append-only log entries are merged on reconnect and offline flight deletions are retained. Simultaneous edits to the same profile/scalar fields can still be last-write-wins.
Airport validation checks the four-letter format only; there is no complete airport directory or airport-time-zone conversion yet.
Existing rows in the earlier profiles, user_progress, wallets and flights tables are not automatically imported into the new pilot_life_data payload.
No live ATC service or real-world aircraft qualification. All ranks, XP, missions and credits remain game mechanics.
Supabase requirement
Run supabase-migration.sql in the Supabase SQL Editor before expecting cross-device account saves to work. It creates a private per-user table, grants only the required operations to authenticated users and applies row-level security. The browser must use only the Supabase publishable key; no service-role key is required or included.