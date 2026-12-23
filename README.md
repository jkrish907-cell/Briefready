# BriefReady

**[Open BriefReady](https://briefready-beryl.vercel.app/)** · [API docs](https://briefready-iygc.onrender.com/docs) · [Service health](https://briefready-iygc.onrender.com/health)

BriefReady helps freelancers turn a client message into an editable project brief before quoting a price or agreeing to a deadline. It separates confirmed work from vague wording, missing decisions, conflicts and exclusions. You can check the original wording, track deliverables and copy the questions that still need answers.

Built by **Krish Jain** for **Team SCOPELENS** · CodeWarriors India 2026 · Round 2

## Try it without signing in

Open the [live app](https://briefready-beryl.vercel.app/), select **Try an example**, then **Analyse Brief**.

> Build a modern café website with a menu and a booking form ASAP. I’ll send the photos. Please suggest a timeline.

The booking form is confirmed, but what happens after a customer submits it? That decision changes the work involved. Here’s how the built-in mock example breaks down the request.

| Client wording | BriefReady classification | What to do next |
| --- | --- | --- |
| “café website with a menu” | Confirmed | Include the site and menu in the checklist. |
| “modern” | Unclear | Ask for a design reference. |
| “booking form” | Confirmed | Include the form in the checklist. |
| Booking behaviour is unspecified | Missing decision | Ask whether a submission sends an enquiry or confirms a reservation. |
| “I’ll send the photos” | Confirmed client responsibility | Track the photos as a client contribution. |
| “ASAP” | Unclear | Ask for a specific launch date. |

Live AI results can vary. To try the review workflow, edit a requirement title and save it, tick a deliverable, then mark one question as resolved.

- **Copy brief** includes the original request, all categories, saved edits, verified quotes, checklist progress and question states. The active filter only changes what you see on screen.
- **Copy pending questions** prepares a message for the client and leaves out resolved questions.

**Copy your work before changing the request, running another analysis or refreshing the page.** The current draft lives in browser memory.

## How quotation checks work

The backend looks for each proposed quote in the submitted message. A quote is verified only when it appears exactly once, with matching case and punctuation. Repeated matches are ambiguous, including overlapping matches such as `ana` in `banana`.

If a confirmed or excluded item lacks verified evidence, the live analysis service moves it to **Unclear** for review. A verified quote confirms the wording appears in the message. You still need to check the interpretation, especially after editing a requirement.

## Run locally

Use Python 3.13, Node.js 24, npm and Git. The commands below use Windows PowerShell. The default **mock** mode runs the built-in examples without an API key. Use **live** mode for arbitrary requests.

### 1. Start the API

```powershell
git clone https://github.com/jkrish907-cell/Briefready.git
Set-Location Briefready/backend
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Check [local health](http://127.0.0.1:8000/health) or open [Swagger UI](http://127.0.0.1:8000/docs) to see the supported examples.

### 2. Start the frontend

Open a second terminal in the cloned repository root.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open [localhost:5173](http://localhost:5173) and select **Try an example**. In mock mode, unsupported messages return a warning and an empty brief.

### 3. Enable live analysis (optional)

Copy [backend/.env.example](backend/.env.example) to `backend/.env` if you do not already have one. Set the following values and restart the API.

```dotenv
AI_PROVIDER=adaption
ADAPTION_API_KEY=replace_with_your_key
MODEL_NAME=gemma-4-26b-a4b-it
```

Use a model available to your Adaption account. Keep the key on the backend and out of Git. Live analysis sends the submitted message to Adaption and may use account credits. Use fictional examples when testing.

| Setting | Where to set it | Local default |
| --- | --- | --- |
| `FRONTEND_ORIGIN` | Backend | `http://localhost:5173` |
| `VITE_API_BASE_URL` | Frontend | `http://127.0.0.1:8000` |
| `AI_TIMEOUT` | Backend | 90 seconds |
| `AI_MAX_OUTPUT_TOKENS` | Backend | 8192 tokens |

If the frontend runs on a different port, update `FRONTEND_ORIGIN` to match the browser origin exactly, without a trailing slash. Restart the API after changing it.

## Architecture

| Layer | Implementation |
| --- | --- |
| [Frontend](frontend/src) | React, TypeScript, Vite and Tailwind CSS. React state holds edits, filters and checklist progress. |
| [API](backend/app/routes/analysis.py) | FastAPI validates the request and selects the mock or live service. |
| [Live analysis](backend/app/services/ai_service.py) | HTTPX calls Adaption. Pydantic validates the structured response before the service builds the brief. |
| [Evidence](backend/app/services/evidence_check.py) | Python checks exact matches and records their start and end positions. |
| [Export](frontend/src/utils) | TypeScript formats the brief and pending questions as plain text for the clipboard. |

### API example

Send `POST /api/analyze` with a JSON body containing a nonblank message of up to 10,000 characters. This example also works in mock mode.

```json
{
  "message": "Build a booking form."
}
```

The response includes the original message, message and analysis IDs, requirements, linked questions and warnings. See the [interactive API reference](https://briefready-iygc.onrender.com/docs) for the full schema.

## Test and build

Run from the repository root after installing both sets of dependencies.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest tests -q
Set-Location ../frontend
npm.cmd run build
```

The [backend tests](backend/tests) cover schema validation, quote matching, API responses and simulated provider failures. The frontend build runs TypeScript checks and produces `frontend/dist`. To check the browser workflow, use the café example and paste both exports into a text editor.

## Deployment

| Service | Project root | Commands |
| --- | --- | --- |
| Render | `backend` | Build with `pip install -r requirements.txt`. Start with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. |
| Vercel | `frontend` | Build with `npm run build`. Serve `dist`. |

Set `VITE_API_BASE_URL` to the Render origin before building the frontend. Set `FRONTEND_ORIGIN` to the Vercel production origin on Render. Configure live credentials only on Render. The API health check is `GET /health`.
