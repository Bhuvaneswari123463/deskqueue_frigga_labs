# DeskQueue

DeskQueue is a support ticket tracker for small teams that need a central place to collect requests. A user submits a ticket with a subject, details, category, and priority. The ticket appears in the submitted list immediately after a successful save and remains visible after a page refresh.

## Features

- Submit support tickets with a subject, details, category, and priority.
- View saved tickets and the total number of submissions.
- Catch missing required fields in the browser and reject invalid requests on the server.
- Store tickets in MongoDB and reload them when the page opens.
- Use the form and ticket list on desktop and narrow screens.

## Demo

![DeskQueue showing a saved support ticket](docs/screenshot.png)

To try the main workflow, submit a ticket, confirm it appears in the list, and refresh the page. The same ticket should still be visible.

## Technology and architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React, Vite, CSS | Renders the ticket form and list, submits requests, and loads saved tickets |
| API | Node.js, Express | Validates incoming requests and handles ticket creation and retrieval |
| Database | MongoDB, MongoDB Node.js driver | Stores ticket documents between sessions |
| Development and verification | Docker, ESLint, Code0 | Runs local MongoDB, checks frontend code, and assists with development tasks |

When a user submits a ticket, React sends it to `POST /api/tickets`. Express validates the request and saves the ticket in MongoDB. After a successful response, React displays the saved ticket. When the page opens or refreshes, React calls `GET /api/tickets` to rebuild the list from the database. During local development, Vite proxies `/api` requests to Express.

### Project structure

| Path | Responsibility |
| --- | --- |
| `client/src/App.jsx` | Ticket form, submitted-ticket list, and API calls |
| `client/src/App.css` | Responsive layout and component styles |
| `client/vite.config.js` | Vite setup and local API proxy |
| `server/index.js` | Express startup, ticket routes, validation, and MongoDB configuration |
| `server/index.test.js` | Backend tests for saving, reading, and rejecting invalid tickets |
| `docs/screenshot.png` | Screenshot of the ticket workflow |

### API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check whether the API is running |
| `GET` | `/api/tickets` | Load saved tickets |
| `POST` | `/api/tickets` | Validate and save a new ticket |

## Run locally

### 1. Install dependencies

Install a current Node.js LTS release and Docker Desktop. From the project root, run:

```powershell
npm --prefix client ci
npm --prefix server ci
```

### 2. Start MongoDB

Start Docker Desktop, then create the local MongoDB container:

```powershell
docker run -d --name deskqueue-mongo-local -p 127.0.0.1:27018:27017 -v deskqueue-data:/data/db mongo:8
```

The command uses port `27018` on the host and port `27017` in the container. The named volume stores database files between container restarts. If the container already exists and is stopped, start it with:

```powershell
docker start deskqueue-mongo-local
```

### 3. Configure the API

Create `server/.env` and add the following local settings:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27018/deskqueue
PORT=3001
```

The `.env` file is ignored by Git.

### 4. Start the API and frontend

From the project root, start Express in one terminal:

```powershell
npm --prefix server run dev
```

Start React in a second terminal:

```powershell
npm --prefix client run dev
```

Open the URL Vite prints, usually `http://localhost:5173`. The API health endpoint is available at `http://127.0.0.1:3001/api/health`.

## Testing and debugging

With MongoDB running and `server/.env` configured, run these commands from the project root:

```powershell
npm --prefix server run test
npm --prefix client run build
npm --prefix client run lint
```

| Check | Result |
| --- | --- |
| Backend tests | Code0 ran three passing tests. The tests covered saving and reading a valid ticket and rejecting invalid input. |
| Frontend build | The Vite production build succeeded. |
| Frontend lint | I ran ESLint from the project root and it completed without errors. |
| Browser validation | Code0 reported that a blank subject was blocked and that a valid submission added a ticket and reset the form. |
| Responsive layout | Code0 reported no horizontal overflow at a viewport width of 360 px in headless Edge. |
| End-to-end persistence | I submitted a ticket in Chrome, refreshed the page, and confirmed that the same ticket remained visible. |

## Code0 development experience

I used the CodeZero AI IDE extension (`frigga.code0`) in VS Code to plan features, implement changes, and run checks. I reviewed the plans and approved the changes through the CodeZero panel.

### 1. Planned and built the React ticket form

I asked Code0 to work from the default React/Vite starter. It proposed a controlled form and a submitted-ticket list backed by React state so I could start with a working UI. I opened the page locally and confirmed that the form and empty list rendered. Code0's browser checks later confirmed that a valid ticket appeared, the form reset, and an empty subject was blocked.

### 2. Styled the form and ticket list

I asked Code0 to reuse the existing React class names and improve the layout while preserving the form behavior. It added spacing, full-width fields, focus styles, and a layout that fits narrow screens. I reviewed the styled page in Chrome. Code0 checked the page at 360 px in headless Edge and reported no horizontal overflow.

### 3. Diagnosed the workspace checkout issue

Code0 reported that it could not edit the repository when the outer `deskqueue` folder was open. I opened the inner folder containing both `client` and `server`, started a fresh Code0 chat, and asked it to confirm access before editing. It confirmed that it could read `client/src/App.jsx` and `server/index.js`, and the backend plan could proceed in the intended workspace.

### 4. Implemented and tested the MongoDB-backed API

Code0 planned and implemented `POST /api/tickets` and `GET /api/tickets`, using the existing form to identify the fields and allowed options. Its first startup check reported that `MONGODB_URI` was missing. I configured `server/.env` and set up local MongoDB on port `27018` because `27017` was already occupied. Code0 then reported that the API started and all three backend tests passed.

### 5. Connected React to the API and verified persistence

Code0 updated React to submit tickets to Express and load saved tickets on page load. It configured Vite's `/api` proxy and ran the client build. I independently submitted a ticket in Chrome and refreshed the page. The ticket remained visible, confirming that the browser workflow saved the ticket to MongoDB and loaded it again after refresh.

## Known limitations

- DeskQueue has one shared ticket list and does not include user accounts or access controls.
- The current workflow supports creating and viewing tickets. Editing, assigning, resolving, and reopening tickets are outside the current scope.
- The setup uses Vite's development proxy for local runs.