# IRL - Innovative Research Lab

IRL is a self-contained, browser-based innovation and research platform demo.
It includes problem discovery, projects, organizations, appointments,
sponsorship, documents, social tools, analytics, and administrative workflows.
The generated app is a static HTML file; demo data is stored in the browser's
local storage.

## Run on Windows

Requirements: Python 3 and a modern browser.

In PowerShell, from the project folder:

```powershell
cd C:\Desktop\IRL-source-code
python scripts\build_irl.py
```

The build prints a summary and generates:

- `download\IRL-Innovative-Research-Lab.html` - the complete app
- `download\IRL-wallpapers.zip` - the wallpaper asset pack

Open the HTML directly, or serve the generated app locally:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory download
```

Open <http://127.0.0.1:8765/IRL-Innovative-Research-Lab.html>. Stop the server
with `Ctrl+C`.

## Demo accounts

Sign in with a username or email:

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

## Google sign-in demo limitation

The **Continue with Google (demo)** button creates a local demo account after
checking email syntax. It does not contact Google or verify that the address
exists or belongs to the person using the app. New demo accounts remain
unverified and can be verified using the local email outbox. Existing IRL
accounts must use their IRL email/username and password.

## Verify the app

Optional browser QA requires Playwright and its Chromium browser:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m playwright install chromium
```

Run focused checks:

```powershell
.\.venv\Scripts\python.exe scripts\smoke.py
.\.venv\Scripts\python.exe scripts\qa_audit.py
.\.venv\Scripts\python.exe scripts\qa_login.py
```

The full test list and feature notes are in [download/README.md](download/README.md).

## Deployment and project structure

The included `vercel.json` configures a static Vercel build. Source modules are
in `src\irl`, build and QA tools in `scripts`, wallpaper assets in `assets`, and
generated deliverables in `download`.

Email delivery is a local preview, payments are sandbox-only, the AI assistant
uses local rules, and app data is stored in the current browser. This is a demo,
not an official government portal or production service.
