# BriefReady | SCOPELENS

Batch 1 checks the connection between a React + TypeScript frontend and FastAPI. No client messages are analysed yet. No provider credentials are required.

## Run locally on Windows

Use Python 3.12, Node.js 24 and Git. Open two PowerShell terminals in the folder containing this README.

### Terminal 1 — FastAPI

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/health or http://127.0.0.1:8000/docs.

### Terminal 2 — React

```powershell
cd frontend
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```

Open http://localhost:5173 and look for **Backend connected**. Stop the API with Ctrl+C and click **Check again**. Restart the API and retry. The page should recover without a refresh.

On macOS or Linux use python3.12, .venv/bin/python and npm in place of the Windows commands.

## Configuration

Both services have working defaults. Copy each .env.example to .env in the same directory only for overrides. Store credentials exclusively in backend/.env. Browser variables are public. FRONTEND_ORIGIN must exactly match the origin in the browser, including protocol and port. Restart both servers after changes.

## Git

The ZIP contains the tracked source files only. From this folder run the following once after extraction.

```powershell
git init -b main
git add .
git status --short
git commit -m "chore: set up BriefReady frontend and API health check"
```

Review the staged list before committing. Keep .env, .venv and node_modules out of Git. For a new GitHub repository use an empty remote and push main after reviewing visibility and contents.
