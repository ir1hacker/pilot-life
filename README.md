Pilot Life
Pilot Life is a mobile-first aviation learning and flight-simulation career companion built with React, Vite and Supabase.
Included in this source bundle
Supabase email/password authentication and local guest mode.
Private per-user cloud save/load for signed-in accounts (after applying the SQL migration); guest data stays on the current browser.
Flight logbook with four-letter ICAO-format checks, date, duration, aircraft, status, notes, deletion and XP reversal for deleted rewarded entries.
A 61-question practice bank across Aircraft Systems, Flight Instruments, Aerodynamics, Weather, Navigation and Operations.
Randomized subject assessments, correct answer scoring, answer explanations and retake rewards based only on improvement over the best previous result.
Mission rewards gated by a passing subject assessment.
Career levels and aircraft eligibility gates using XP, subject assessment results and mission completion. These are game progression only.
Virtual wallet, transaction history, simulated expenses and a one-time bonus guard. Credits have no cash value.
Profile editing, validated JSON backup import/export, responsive navigation and dark/light themes.
Automated domain tests using Node's built-in test runner.
Local development
Install Node.js 20 or newer.
Run npm install.
Copy .env.example to .env and set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (the Supabase publishable/anon client key only).
Run npm run dev.
Run npm test for the domain tests or npm run build for a production build.
Supabase setup
In Supabase SQL Editor, run supabase-migration.sql once.
In your hosting provider's environment settings, add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
Trigger a fresh deployment after changing build-time environment variables.
The migration creates public.pilot_life_data with row-level security. Each signed-in user can read, insert and update only the row whose user_id matches their authenticated Supabase ID. Do not add a service-role key to this repository, browser code, or public hosting variables.
Current limitations
The question bank contains 61 questions, not the previously discussed 300-question target.
There is no live SimBrief API integration, Aerofly telemetry integration, airline contract system, or real-time ATC connection in this bundle.
Cloud state is loaded on sign-in/session start and saved after changes. Append-only logs merge on reconnect and offline flight deletions are retained; simultaneous edits to the same profile/scalar fields can still be last-write-wins.
A full Vite production build and live Supabase round-trip could not be executed in this environment because the npm registry was unreachable. The source syntax and built-in domain tests were checked locally.
All recorded flights, ranks, missions, qualifications and credits are simulated game data. They are not real-world flight training, licences, employment or financial value .