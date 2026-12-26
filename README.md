# IRL - Innovative Research Lab

IRL is a local, static web-app demo. It does not need a backend, database, or
Node.js to run. Demo data is stored in the browser's local storage.

## Run on Windows

From PowerShell in the project folder:

```powershell
cd C:\Desktop\IRL-source-code
python scripts\build_irl.py
```

The build prints the icon, wallpaper, route, HTML, and ZIP summaries and
generates:

- `download\IRL-Innovative-Research-Lab.html` - the complete app
- `download\IRL-wallpapers.zip` - the wallpaper asset pack

Open `download\IRL-Innovative-Research-Lab.html` in a modern browser to use the
app. Alternatively, serve the project locally:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000/download/IRL-Innovative-Research-Lab.html>.
Stop the server with `Ctrl+C`.

### Demo login

Use an account ID/email or username and password:

| Role | Username | Email | Password |
| --- | --- | --- | --- |
| Administrator | `admin` | `admin@irl.demo` | `Admin@123` |
| Moderator | `moderator` | `moderator@irl.demo` | `Demo@123` |
| Support | `support` | `support@irl.demo` | `Demo@123` |
| Innovator | `innovator` | `innovator@irl.demo` | `Demo@123` |
| Researcher | `researcher` | `researcher@irl.demo` | `Demo@123` |

Other demo roles and the full feature list are documented in
[download/README.md](download/README.md).

## Verify the build

The build itself requires only Python 3 and the files in this repository.
To run the browser smoke test, install the optional QA dependencies and
Chromium once:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m playwright install chromium
```

Then run the checks:

```powershell
.\.venv\Scripts\python.exe scripts\smoke.py
.\.venv\Scripts\python.exe scripts\qa_audit.py
```

See [download/README.md](download/README.md) for additional QA scripts and
project details. Features that need external services (email delivery, real
payments, Google sign-in, external AI, and server-side storage) are simulated or
unavailable in this offline demo. Google sign-in fails closed until real OAuth
is implemented and configured; the app never treats a typed email as proof of
a Google account.
