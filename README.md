# BriefReady

**[Open BriefReady](https://briefready-beryl.vercel.app/)** · [API docs](https://briefready-iygc.onrender.com/docs) · [Service health](https://briefready-iygc.onrender.com/health)

BriefReady helps freelancers turn a client message into an editable project brief, then keep that brief up to date as the client replies or changes their mind. It separates confirmed work from vague wording, missing decisions, conflicts and exclusions, and shows the client's own words beside each item.

Built by **Krish Jain** for **Team SCOPELENS** · CodeWarriors India 2026 · Final Round

## What Round 3 added

1. **Client clarification workflow.** Attach a client's reply to an open question, get suggested changes to the linked requirements, and accept or reject each one. The original request and its quotations are kept.
2. **Saved projects and versions.** Named projects are saved in the browser and survive a refresh. Save versions of a brief and compare any two to see added, removed and modified requirements.
3. **Scope comparison.** Mark a version as agreed with the client, paste a later message, and see additions, modifications and conflicts, including requests for something previously excluded, each with a quotation.

Also added: the brief is no longer cleared when you edit the message, requirements can be removed, and the page says when the server is waking up.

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

Live AI results can vary. To try the review workflow, edit a requirement, tick a deliverable, then mark one question as resolved.

### Try the follow-up features

1. Analyse this message:

   > Build a café website with a menu page. Online payments are not needed. I will send the photos next week.

2. Under **Versions**, select **Save version**, then **Mark agreed**.
3. Under **Client updates**, choose **Check a new message for scope changes** and paste:

   > Actually, please add Razorpay payments for online orders. Also include a photo gallery.

4. Payments should be flagged as a **Conflict** and the gallery as an **Addition**. Accept or reject each one.
5. Compare **Version 1** with **Current draft**.

To try a reply, analyse a vaguer request such as "I need a website for my gym with a booking form. Make it soon.", pick one of the questions under **Reply to a question** and answer it.

- **Copy brief** includes the original request, all categories, saved edits, verified quotes (later messages are labelled), checklist progress and question states.
- **Copy pending questions** prepares a message for the client and leaves out resolved questions.

## How suggestions are checked

- The AI sees short names such as `R1`, never internal IDs. A reference it invents is dropped.
- Each suggestion is validated on its own. A malformed one is left out with a warning and the others are kept.
- A suggestion is shown only if its quotation appears exactly once in the new message.
- Code, not the AI, labels a conflict: reversing an exclusion, or removing something confirmed.
- Nothing changes until you accept it. A suggestion can't be applied if you changed that requirement after requesting it.

## Privacy and limitations

- Projects are stored only in this browser's `localStorage`, unencrypted. There are no accounts and no sync. Clearing site data deletes them, and anyone using the same browser profile can read them.
- Messages you analyse are sent to the backend and to Adaption, the AI provider. Don't paste confidential client information.
- A verified quotation proves the wording is in the message, not that the interpretation is right. The warning for negative words such as "not" is a simple check and can miss cases.
- Version comparison matches requirements by ID, then by title. After running a new analysis, a reworded title shows as one removed and one added.
- "Agreed" is a mark you set yourself. The app does not contact the client.
- Using two tabs on the same project can overwrite changes.
- There is no request rate limit.
- The free backend sleeps when idle, so the first request can take about a minute.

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

Open [localhost:5173](http://localhost:5173) and select **Try an example**. In mock mode, unsupported messages return a warning and an empty brief, and client-update suggestions are a fixed sample labelled as demo output.

### 3. Enable live analysis (optional)

Copy [backend/.env.example](backend/.env.example) to `backend/.env` if you do not already have one. Set the following values and restart the API.

```dotenv
AI_PROVIDER=adaption
ADAPTION_API_KEY=replace_with_your_key
MODEL_NAME=gemma-4-26b-a4b-it
```

Use a model available to your Adaption account. Keep the key on the backend and out of Git. Live analysis sends the submitted message, and for client updates the related requirements, to Adaption and may use account credits. Use fictional examples when testing.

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
| [Frontend](frontend/src) | React, TypeScript, Vite and Tailwind CSS. A reducer holds the open project, which is saved to `localStorage`. |
| [API](backend/app/routes/analysis.py) | FastAPI validates the request and selects the mock or live service. |
| [Live analysis](backend/app/services/ai_service.py) | HTTPX calls Adaption. Pydantic validates the structured response before the service builds the brief. |
| [Client updates](backend/app/services/proposal_service.py) | Validates each AI suggestion, verifies its quote and labels it. |
| [Project state](frontend/src/state/projectReducer.ts) | Applies accepted suggestions, versions and edits. |
| [Evidence](backend/app/services/evidence_check.py) | Python checks exact matches and records their start and end positions. |
| [Export](frontend/src/utils) | TypeScript formats the brief and pending questions as plain text for the clipboard. |

### API example

Send `POST /api/analyze` with a JSON body containing a nonblank message of up to 10,000 characters. This example also works in mock mode.

```json
{
  "message": "Build a booking form."
}
```

Send `POST /api/propose` for client updates, with `mode` (`reply` or `scope`), `message`, `question` and `requirements` (each with `id`, `title`, `description`, `status`). It returns suggestions and warnings and stores nothing.

The analysis response includes the original message, message and analysis IDs, requirements, linked questions and warnings. See the [interactive API reference](https://briefready-iygc.onrender.com/docs) for the full schema.

## Test and build

Run from the repository root after installing both sets of dependencies.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest tests -q
Set-Location ../frontend
npm.cmd run build
```

The [backend tests](backend/tests) cover schema validation, quote matching, client-update suggestions, API responses and simulated provider failures. They use a simulated AI, not the live model. The frontend build runs TypeScript checks and produces `frontend/dist`. To check the browser workflow, use the café example and paste both exports into a text editor.

## Deployment

| Service | Project root | Commands |
| --- | --- | --- |
| Render | `backend` | Build with `pip install -r requirements.txt`. Start with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. |
| Vercel | `frontend` | Build with `npm run build`. Serve `dist`. |

Set `VITE_API_BASE_URL` to the Render origin before building the frontend. Set `FRONTEND_ORIGIN` to the Vercel production origin on Render. Configure live credentials only on Render. The API health check is `GET /health`.
