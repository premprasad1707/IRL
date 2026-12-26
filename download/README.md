# IRL – Innovative Research Lab (static demo build)

For the short project quick start, see the [root README](../README.md).

A single self-contained HTML app (`IRL-Innovative-Research-Lab.html`, ~5.89 MB) implementing the
"MASTER AI SOFTWARE DEVELOPMENT PROMPT" for IRL as a **static page** — no backend server required,
everything stored in the browser's local storage. Sample records carry a `Demo` badge.

## Run the application locally (step-by-step on Windows)

Run these commands one by one in PowerShell:

### Step 1: Open the project folder

```powershell
cd C:\Desktop\IRL-source-code
```

### Step 2: Build the application

```powershell
python scripts\build_irl.py
```

The command prints a build summary and creates `download\IRL-Innovative-Research-Lab.html`
and `download\IRL-wallpapers.zip`.

### Step 3: Start a local web server

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory download
```

Then open this URL in your browser:

```text
http://127.0.0.1:8765/IRL-Innovative-Research-Lab.html
```

*(Alternative without a server: double-click or open `download\IRL-Innovative-Research-Lab.html` directly in your browser. All data is stored in that browser's `localStorage`.)*

### Step 4: Sign in

- **Email / username + password:** Choose **Log in**, then enter any demo account below (for example `admin` / `Admin@123`).
- **Continue with Google (demo):** The offline demo checks email syntax but does not contact Google or confirm that an address has a Google account. An unused address creates a local account that must be verified through the local email outbox. Existing IRL accounts must use email/username and password.

### Optional: set up & run automated QA tests (one by one)

1. Create a Python virtual environment:

   ```powershell
   python -m venv .venv
   ```

2. Install Playwright in `.venv`:

   ```powershell
   .\.venv\Scripts\python.exe -m pip install playwright
   ```

3. Install Chromium for Playwright:

   ```powershell
   .\.venv\Scripts\python.exe -m playwright install chromium
   ```

4. Run the Node.js module harness check (optional, requires Node.js):

   ```powershell
   $files = (Get-ChildItem src\irl\*.js | Sort-Object Name | ForEach-Object { $_.FullName }); node scripts\harness.mjs @files
   ```

5. Run the Playwright QA checks one by one:

   ```powershell
   .\.venv\Scripts\python.exe scripts\smoke.py
   .\.venv\Scripts\python.exe scripts\walk.py
   .\.venv\Scripts\python.exe scripts\qa_audit.py
   .\.venv\Scripts\python.exe scripts\qa_login.py
   .\.venv\Scripts\python.exe scripts\qa_icon_controls.py
   .\.venv\Scripts\python.exe scripts\qa_demo_accounts.py
   .\.venv\Scripts\python.exe scripts\wallpaper_test.py
   .\.venv\Scripts\python.exe scripts\home_check.py
   ```

The scripts build neither a production server nor real external services. They
exercise the local static demo in Chromium.

Demo accounts (the login ID accepts the email address or the username):

| Interface / role | Account ID | Username | Email / login ID | Password |
| --- | --- | --- | --- | --- |
| Administrator | `USR-2026-0001` | `admin` | `admin@irl.demo` | `Admin@123` |
| Moderator | `USR-2026-0002` | `moderator` | `moderator@irl.demo` | `Demo@123` |
| Support | `USR-2026-0003` | `support` | `support@irl.demo` | `Demo@123` |
| Innovator | `USR-2026-0004` | `innovator` | `innovator@irl.demo` | `Demo@123` |
| Innovator 2 | `USR-2026-0005` | `sunita` | `sunita@irl.demo` | `Demo@123` |
| Researcher / organization representative | `USR-2026-0006` | `researcher` | `researcher@irl.demo` | `Demo@123` |
| Mentor | `USR-2026-0007` | `mentor` | `mentor@irl.demo` | `Demo@123` |
| Sponsor | `USR-2026-0008` | `sponsor` | `sponsor@irl.demo` | `Demo@123` |
| Organization representative | `USR-2026-0009` | `org` | `org@irl.demo` | `Demo@123` |

## What is real vs simulated (read this)

Real (works fully, offline): authentication with hashed passwords (PBKDF2, 120k iterations),
email verification codes, password reset, session management, role permissions, the Problem Center
(20-field statements, 8 filters, moderation queue), the Innovation Hub (14-step wizard, lifecycle,
versions, comments), Explore, organization directory + representative console + verification
workflow, Appointment Center (17 fields, workflow, bookable slots, double-booking prevention,
9 transactional email templates), Sponsorship (9 types, applications, milestones, agreement records,
disbursement records), sandbox payments (labelled, no card data), secure documents (5 access levels,
access logs, signed-link demo), AI assistant (six features, local rule-based), knowledge base,
news/shorts, messages, notifications, analytics, account dashboard, settings (export/import/reset),
help centre, support tickets, consent-based talent discovery, admin dashboard (users, verification,
moderation, transactions, AI config, categories & wallpapers with upload, public sources, security
logs, tickets, platform settings), and the dynamic category wallpaper system (18 themes ×
desktop/mobile/thumbnail WebP embedded, crossfade switching without reload, accent theming,
adaptive scrims, gradient fallback).

Simulated / not implemented: email delivery (messages appear as local previews),
real payments (no real card or funds are processed), an external LLM provider,
Google OAuth, and server-side data storage. The Google button is an explicitly
labelled offline demo: it checks email syntax only and never treats a typed
address as proof of Google account ownership.

## Wallpaper system (Section 6)

- `IRL.__WALLPAPERS__` injects 18 themes (`desktop` 1600px, `mobile` 560px, `thumb` 320px WebP).
- Components: `T.attach` (DynamicCategoryBackground with crossfade layers + particles),
  `T.hero` / `T.card` / `T.tile` (CategoryHero / CategoryCard / CategoryTile), lazy thumbnail loader,
  gradient fallback, adaptive readability scrim, `data-cat` on `<html>` + CSS variables for accents.
- Category switching happens through the router (`?cat=`), never reloads the page; the theme persists
  across navigation (localStorage). Admin → Categories & wallpapers can recolour, re-icon, and upload
  a custom wallpaper per category, and create custom categories.
- The landing-page focus areas use a swipeable carousel: three cards are shown on desktop and two on
  mobile, with arrow controls to reach the remaining categories.

## Source layout

```
src/irl/00_head.html   page shell + base CSS
src/irl/10a_core.js    utilities, crypto, icons, toast
src/irl/10b_auth.js    auth, roles/permissions, notifications, email outbox
src/irl/10c_themes.js  wallpaper engine (attach/hero/card/tile/admin)
src/irl/10d_router.js  hash router, guards, ?cat= theme switching
src/irl/10e_ai.js      demo AI (chat, analysis, matching, appointment prep, documents, next steps)
src/irl/20_ui.js       UI kit (buttons, cards, tables, modals, declarative forms, files)
src/irl/21_layout.js   app shell (sidebar with the 15 menu items, topbar, drawer)
src/irl/22_charts.js   dependency-free SVG charts
src/irl/30-32_*.js     seed data (demo users/orgs, problems, projects, appointments, …)
src/irl/40-52_*.js     shared page helpers + all page modules (routes)
src/irl/90_boot.js     boot + link interception
src/irl/99_tail.html   page CSS
scripts/build_irl.py   concatenates modules, embeds wallpapers/icons, writes download/HTML + zip
scripts/*.py|*.mjs     asset pipeline, harness, headless smoke/acceptance tests
assets/                wallpaper sources, WebP variants + manifest, demo password hashes
```

Rebuild: `python scripts\build_irl.py` on Windows (regenerates
`download\IRL-Innovative-Research-Lab.html` and `download\IRL-wallpapers.zip`).
The build locates the workspace relative to the script. When the optional Lucide
package under `assets/idx_lucide\` is absent, the builder reuses the icon set
embedded in the current HTML output.

## Tests

- `node scripts\harness.mjs src\irl\*.js` — loads every module headlessly (seed build included).
- `python scripts\smoke.py` — Chromium smoke check across public and signed-in routes.
- `python scripts\walk.py` — walks application routes and reports render errors.
- `python scripts\qa_audit.py` — checks routes, console errors, layout overflow, theme persistence,
  search relevance, skill indexing, autocomplete, and the external-search fallback.
- `python scripts\qa_login.py` — checks login, password visibility, reset validation, and responsive layout.
- `python scripts\qa_icon_controls.py` — clicks enabled SVG-bearing buttons one at a time across the route list.
- `python scripts\qa_demo_accounts.py` — verifies all nine role-specific username/password accounts.
- `python scripts\wallpaper_test.py` — Section 6 acceptance: 6+ distinct themes switch without reload,
  accent/gradient/image change per category, crossfade layers present.

## Notes on public listings

DRDO, ISRO, DST, CSIR, ICAR, MoEFCC, CPCB and NITI Aayog are listed with widely published
information only (name, parent ministry, official website). They are research references — not IRL
partners; no appointments, endorsements or private contact details are implied. Verification sources
are recorded in Admin → Public sources.
