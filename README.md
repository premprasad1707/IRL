# IRL - Innovative Research Lab

IRL is a self-contained, browser-based prototype for an innovation and research collaboration platform. It includes problem discovery, project and organization management, appointments, sponsorship, secure documents, social tools, analytics, an offline demo AI, and administrative workflows.

The application is implemented as a static HTML build with embedded JavaScript, icons, wallpapers, and demo data. Data is stored in the browser's `localStorage`; no backend or external database is required.

## Features

- Problem Center with filtering and moderation
- Innovation Hub with project lifecycle and multi-step creation
- Organization directory and representative console
- Appointment scheduling and workflow management
- Sponsorship applications, milestones, and agreements
- Sandbox payment flows and signed-link document demos
- Demo AI assistant and knowledge base
- News, shorts, messages, notifications, and analytics
- Role-based demo accounts and local authentication
- 18 dynamic category themes with desktop, mobile, and thumbnail wallpapers
- Light/dark visual modes and responsive layouts

## Run locally

### Prerequisites

- Python 3
- A modern browser

### Build

```bash
python3 scripts/build_irl.py
```

This creates:

- `download/IRL-Innovative-Research-Lab.html`
- `download/IRL-wallpapers.zip`

### Serve

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory download
```

Open <http://127.0.0.1:8765/IRL-Innovative-Research-Lab.html>.

The generated HTML can also be opened directly in a browser.

### Windows

```powershell
python scripts\build_irl.py
python -m http.server 8765 --bind 127.0.0.1 --directory download
```

Then open <http://127.0.0.1:8765/IRL-Innovative-Research-Lab.html>.

## Demo accounts

Login accepts either the username or email address.

| Role | Username | Email | Password |
| --- | --- | --- | --- |
| Administrator | `admin` | `admin@irl.demo` | `Admin@123` |
| Moderator | `moderator` | `moderator@irl.demo` | `Demo@123` |
| Support | `support` | `support@irl.demo` | `Demo@123` |
| Innovator | `innovator` | `innovator@irl.demo` | `Demo@123` |
| Innovator 2 | `sunita` | `sunita@irl.demo` | `Demo@123` |
| Researcher | `researcher` | `researcher@irl.demo` | `Demo@123` |
| Mentor | `mentor` | `mentor@irl.demo` | `Demo@123` |
| Sponsor | `sponsor` | `sponsor@irl.demo` | `Demo@123` |
| Organization representative | `org` | `org@irl.demo` | `Demo@123` |

## Deployment

The included `vercel.json` defines a static Vercel build:

- Runs `scripts/build_irl.py` during the build
- Outputs `dist`
- Uses `download/IRL-Innovative-Research-Lab.html` as `dist/index.html`

## Project structure

```text
src/irl/       Application source modules
scripts/       Build, asset, harness, and QA scripts
assets/        Wallpapers, icons, hashes, and generation metadata
upload/        Uploaded source material
download/      Generated HTML and wallpaper archive
vercel.json    Static deployment configuration
```

Key source groups:

- `00_head.html` and `99_tail.html` define the page shell and styles
- `10a` through `10e` contain core utilities, authentication, themes, routing, and demo AI
- `20` and `21` contain the UI kit, layout, and charts
- `30` through `32` contain seed data and demo workflows
- `40` through `52` contain application pages and administrative features
- `90_boot.js` initializes the application

## Build and test scripts

```bash
python3 scripts/build_irl.py
node scripts/harness.mjs src/irl/*.js
python3 scripts/smoke.py
python3 scripts/walk.py
python3 scripts/qa_audit.py
python3 scripts/qa_login.py
python3 scripts/qa_icon_controls.py
python3 scripts/qa_demo_accounts.py
python3 scripts/wallpaper_test.py
python3 scripts/home_check.py
```

The browser QA scripts use Playwright and Chromium. Install them locally with:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install playwright
.venv/bin/python -m playwright install chromium
```

On Windows, activate the equivalent virtual environment and use `.venv\Scripts\python.exe` instead.

## Demo limitations

- Email delivery is simulated with a local preview outbox
- Payments are sandbox-only; no real card or funds are processed
- Google sign-in is a local demo account picker, not external OAuth
- The AI assistant uses local rules rather than an external LLM
- Application data is stored only in the current browser
- Public organizations are listed from widely published information and are not represented as IRL partners

## License

No license has been declared for this repository.
