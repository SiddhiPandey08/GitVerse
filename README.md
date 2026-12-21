# GitVerse

<p align="center">
  <img src="./frontend/src/assets/logo.png" alt="GitVerse winking cat mascot" width="112" />
</p>

<p align="center"><strong>Version control with chat and meetings inside every repository.</strong></p>

<p align="center">
  <a href="https://git-verse-olive.vercel.app/"><img src="https://img.shields.io/badge/Live%20demo-GitVerse-2ea44f" alt="Live demo" /></a>
  <img src="https://img.shields.io/badge/Stack-React%20%7C%20Express%20%7C%20MongoDB-6f42c1" alt="React, Express, MongoDB" />
  <img src="https://img.shields.io/badge/License-ISC-blue" alt="ISC license declared in backend package metadata" />
</p>

GitVerse is a full-stack version control platform with a custom gitv CLI and repository-scoped collaboration. Each repository has persistent chat channels and live video meetings next to its files, commits and issues, so a team can ship and discuss in one place.

## Try the live demo

- **App:** [git-verse-olive.vercel.app](https://git-verse-olive.vercel.app/)
- **Email:** `demo@seed.gitverse.dev`
- **Password:** `Password123!` 

<!-- TODO: Capture the dashboard and save it as docs/screenshots/dashboard.png. -->
<!-- ![GitVerse dashboard](./docs/screenshots/dashboard.png) -->

<!-- TODO: Record a short repository chat and meeting walkthrough as docs/media/repo-collaboration.gif. -->
<!-- ![Repository collaboration walkthrough](./docs/media/repo-collaboration.gif) -->

## Why GitVerse

GitVerse brings repository work and team conversation into one place. Each
repository has channels for ongoing discussion and a meeting space for live
calls, while `gitv` provides a local command-line workflow for snapshots,
commits, and syncing files. Collaboration uses direct pushes rather than a
pull-request workflow.

## Features

### Accounts and access

- JWT-based signup and login, with authentication middleware protecting API
  routes.
- Repository ownership checks for owner-only operations, plus separate
  write-access checks for pushes.
- Public repositories can be viewed by authenticated users; private repository
  access is restricted to the owner and collaborators.

### Repositories and code

- Create and manage repositories, browse files and code, and view commit
  history and diffs.
- Store commit files in S3-compatible object storage. The API issues signed
  upload and download URLs; the CLI transfers files through those URLs.
- Create and manage repository issues.

### Collaboration model

GitVerse has three roles per repository. There is no separate "contributor"
role and no pull-request workflow: work lands through direct pushes, and
review is an optional flag after the fact.

| Capability                                 | Owner | Collaborator | Viewer (public repo) |
| ------------------------------------------ | :---: | :----------: | :------------------: |
| Browse files, commits, diffs, issues       |   ✓   |      ✓       |          ✓           |
| Open issues                                |   ✓   |      ✓       |          ✓           |
| Request collaboration (via an issue)       |  n/a  |     n/a      |          ✓           |
| Push commits with `gitv`                   |   ✓   |      ✓       |          ✗           |
| Flag a commit as needing review            |   ✓   |      ✓       |          ✗           |
| Chat in repository channels                |   ✓   |      ✓       |          ✓           |
| Start a meeting                            |   ✓   |      ✓       |          ✗           |
| Join a live meeting                        |   ✓   |      ✓       |     ✓ (as viewer)    |
| Mark a commit reviewed                     |   ✓   |      ✗       |          ✗           |
| Revert a commit from the web app           |   ✓   |      ✗       |          ✗           |
| Add or remove collaborators, edit settings |   ✓   |      ✗       |          ✗           |

Private repositories are visible only to the owner and collaborators.

**How someone becomes a collaborator**

1. A viewer finds a bug or has a fix and opens an issue marked as a
   collaboration request.
2. The owner reviews the request and approves it (or declines it).
3. On approval the viewer becomes a collaborator and can push immediately.
   The owner can also add collaborators directly.

**How changes are reviewed**

1. A collaborator commits with `gitv commit "message" --review` and pushes.
2. The commit appears in the repository as needing review.
3. The owner inspects the diff and marks it reviewed, or reverts it from the
   web app. A web revert creates a new revert commit in the remote history.
   `gitv revert` is separate and only restores local files.

### Chat and meetings

- Persistent, per-repository chat channels. Channel messages are stored and
  broadcast in real time.
- Repository-scoped scheduled and live meetings, with meeting status,
  participants, and history stored by the backend.
- WebRTC peer-to-peer media connections use Socket.IO for signaling. Any signed-in user with access to the repository can join a live call as a viewer; only the owner and collaborators can start a meeting in repositories.

### Profiles and discovery

- User profiles and a contribution heatmap based on repository, issue, and
  commit activity.
- Explore repositories and a dashboard feed.
- A seed script that creates demo users, repositories, commits, issues, and
  related data.

### Frontend

- Scroll-driven landing page sections built with GSAP ScrollTrigger.
- Material UI theming with four color atmospheres (Sakura, Matcha, Rainy, and
  Sunset), each available in light and dark modes.

## User flow

### Owner

```mermaid
flowchart LR
  A["Sign up / log in"] --> B["Create repository<br/>(public or private)"]
  B --> C["gitv init, gitv login"]
  C --> D["gitv add, commit, push"]
  D --> E["Invite collaborators<br/>or approve requests"]
  E --> F["Chat and meet<br/>in the repository"]
  F --> G["Review flagged commits<br/>or revert"]
```

<!-- TODO: Capture the owner flow (create repository, copy the init command, review a commit) as docs/screenshots/flow-owner.png. -->
<!-- ![Owner flow](./docs/screenshots/flow-owner.png) -->

### Viewer to collaborator

```mermaid
sequenceDiagram
  participant V as Viewer
  participant R as Repository
  participant O as Owner
  V->>R: Browse a public repository
  V->>R: Join chat or a live meeting
  V->>R: Open an issue requesting collaboration
  R->>O: Request appears in issues
  O->>R: Approve
  R->>V: Viewer becomes collaborator
  V->>R: gitv clone, edit, commit --review, push
  O->>R: Mark reviewed (or revert)
```

<!-- TODO: Capture a collaboration request and its approval as docs/screenshots/flow-collaboration-request.png. -->
<!-- ![Collaboration request flow](./docs/screenshots/flow-collaboration-request.png) -->

### Step by step

1. **Sign up or log in** on the web app (JWT session).
2. **Create a repository.** The owner creates it in the web app and copies
   its 24-character ID and the `--api` command shown there.
3. **Link a local folder.** Run `gitv init <repoId> --api <url>` (or
   `gitv clone <repoId>` to start from existing files), then `gitv login`.
4. **Commit and push.** `gitv add`, `gitv commit "message" [--review]`,
   `gitv push`. Files go to object storage through signed URLs.
5. **Collaborate.** Teammates `gitv pull`, push their own commits, and use
   the repository's chat channels and meeting space.
6. **Review and recover.** The owner marks flagged commits reviewed or
   reverts a commit from the web app.
7. **Discover.** Other users find the repository through Explore and the
   dashboard feed, and can start the viewer-to-collaborator flow above.

<!-- TODO: Capture a repository chat channel and an in-progress meeting as docs/screenshots/flow-chat-meeting.png. -->
<!-- ![Repository chat and meeting](./docs/screenshots/flow-chat-meeting.png) -->

## The `gitv` CLI

Install the CLI from `backend/` with `npm run setup` (installs dependencies and
links the `gitv` executable), or run `npm install` followed by `npm link` in
that directory.

> **Order matters:** create a repository in the web app, run `gitv init
<repoId>` in its local folder, then run `gitv login`. The CLI stores the
> repository link and login token in the local `.gitV/config.json` file.

```console
cd my-project
gitv init <24-character-repo-id> --api http://localhost:3000
gitv login
gitv add README.md
gitv commit "Document the project" --review
gitv push
```

<details>
<summary>CLI command reference</summary>

| Command                                                | Description                                                                                              |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `gitv init <repoId> [--api <url>]`                     | Link the current folder to an existing repository. The repository ID is a 24-character MongoDB ObjectId. |
| `gitv clone <repoId> [--api <url>]`                    | Create a local folder for an existing repository, link it, and pull its files.                           |
| `gitv login [--email <email>] [--password <password>]` | Sign in and save the token in `.gitV/config.json`. Without flags, the CLI prompts for credentials.       |
| `gitv add <file>`                                      | Stage a file in the local `.gitV` workspace.                                                             |
| `gitv commit <message> [--review]`                     | Create a local snapshot commit. `--review` requests a review when the commit is pushed.                  |
| `gitv push`                                            | Upload local commits to the linked remote repository.                                                    |
| `gitv pull`                                            | Download remote commits and update local files.                                                          |
| `gitv revert <commitHashID>`                           | Restore local files to a local commit. This command is local-only; it does not create a remote revert.   |
| `gitv log [--oneline] [-n <count>]`                    | Show local commit history.                                                                               |
| `gitv whoami`                                          | Show the linked repository and login status.                                                             |
| `gitv launch`                                          | Start the backend server. `npm start` in `backend/` runs this command.                                   |

An API URL can also be supplied through `GITV_API_URL`. `gitv init --api`
saves a per-folder API URL in `.gitV/config.json`.

</details>

### Example terminal session

Create the repository in the web app first, then replace the placeholder ID
with its 24-character repository ID:

```console
cd my-project
gitv init <repo-id> --api http://localhost:3000
gitv login
gitv add README.md
gitv commit "Add project documentation" --review
gitv push
gitv pull
```

`gitv revert` replays local history only. The owner-side web revert is a
separate operation and records the revert in the remote repository.

## Technology

Versions below are the dependency ranges declared in the respective
`package.json` files.

| Area      | Libraries / tools                                                                                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend  | React / React DOM `^19.2.7`, Vite `^8.1.1`, React Router `^7.18.1`, Material UI `^9.2.0`, Tailwind CSS `^4.3.2`, GSAP `^3.15.1`, Framer Motion `^15.0.1`, Axios `^1.18.1`, Socket.IO Client `^4.8.4` |
| Backend   | Node.js ES modules, Express `^5.2.1`, Mongoose `^9.7.3`, MongoDB Node.js driver `^7.4.0`, JSON Web Token `^9.0.3`, Socket.IO `^4.8.3`, Axios `^1.20.0`                                               |
| Database  | MongoDB, accessed through Mongoose and `MONGODB_URI`                                                                                                                                                 |
| Storage   | MinIO for local development; S3-compatible API via AWS SDK `^2.1693.0`                                                                                                                               |
| Real-time | Socket.IO for chat and WebRTC signaling; browser WebRTC APIs for peer-to-peer media                                                                                                                  |
| DevOps    | Docker Compose for MinIO; Vercel rewrite configuration for the frontend                                                                                                                              |
| CLI       | `yargs` `^18.0.0`, `@inquirer/prompts` `^8.7.2`, Axios `^1.20.0`, and `uuid` `^14.0.1`                                                                                                               |

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React app"] -->|"HTTPS / JWT REST"| API["Express API"]
  Browser <-->|"Socket.IO chat + signaling"| API
  Browser <-->|"WebRTC peer-to-peer media"| Peer["Other meeting participants"]
  CLI["gitv CLI"] -->|"HTTPS / JWT REST"| API
  API -->|"Mongoose / MONGODB_URI"| Mongo[("MongoDB<br/>(Atlas or local)")]
  API -->|"Signed upload/download URLs"| Storage[("MinIO / S3-compatible storage")]
  CLI -.->|"File transfer using signed URLs"| Storage
```

- **Storage:** MinIO provides an S3-compatible local object store. The backend
  generates signed URLs so the CLI can upload and download repository files
  without holding storage credentials.
- **Access:** Repository access is resolved as owner, collaborator, or viewer.
  Owners control collaborator membership; owners and collaborators can push.
- **Collaboration:** Commits are pushed directly to a repository. The optional
  review-needed flag and owner-side review/revert actions complement this
  workflow; pull requests are not implemented.
- **Meetings:** Socket.IO carries signaling and repository events; the browser
  establishes WebRTC peer connections for media.

The code connects to MongoDB through `MONGODB_URI`; it does not determine
whether a deployment uses MongoDB Atlas or another MongoDB host.

## Project structure

```text
.
├── backend/
│   ├── config/          Environment validation and S3 client configuration
│   ├── controllers/     REST handlers and gitv CLI command implementations
│   ├── middlewares/     Authentication and repository authorization
│   ├── models/          Mongoose schemas for users, repos, commits, chat, issues, and meetings
│   ├── routes/          Express API route definitions
│   ├── scripts/         Database migration scripts
│   ├── seed/            Demo data seeder and seed manifest
│   ├── sockets/         Repository channel and meeting Socket.IO handlers
│   ├── utils/           Access checks, meeting helpers, and shared utilities
│   ├── docker-compose.yml
│   ├── index.js         gitv command entry point
│   └── server.js        Express, MongoDB, and Socket.IO startup
└── frontend/
    ├── public/          Static public assets
    ├── src/
    │   ├── api/         Frontend API clients
    │   ├── components/  Authentication, dashboard, repositories, profiles, and landing page
    │   ├── features/    Meeting UI and related components
    │   ├── hooks/       Shared React hooks
    │   ├── seed/        Frontend demo data
    │   ├── theme/       Material UI palette and theme creation
    │   └── utils/       Shared frontend utilities
    ├── vercel.json      SPA route rewrite
    └── vite.config.js   Vite configuration
```

## Getting started

### Prerequisites

- Node.js 20 or newer and npm
- Docker with the Compose plugin
- A MongoDB instance
- MinIO (or another S3-compatible storage service)

### Environment variables

Create `backend/.env` from `backend/.env.example` and `frontend/.env` from
`frontend/.env.example`. The block below lists variable names only; supply
values for your local services. The backend requires a MongoDB URI, JWT
secret, allowed client origin, and S3-compatible endpoint, credentials, and
bucket. In production, `JWT_SECRET` must be at least 32 characters and
`CLIENT_ORIGIN` must contain one or more allowed origins.

<details>
<summary>Environment variable names</summary>

```dotenv
# backend/.env
MONGODB_URI=
JWT_SECRET=
CLIENT_ORIGIN=
PORT=
S3_ENDPOINT=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_BUCKET=
SEED_CONFIRM=
SEED_ALLOW_REMOTE=

# frontend/.env
VITE_API_URL=
VITE_SOCKET_URL=
VITE_ICE_SERVERS=
```

`VITE_API_URL` is required for production frontend builds. `VITE_SOCKET_URL`
defaults to the API URL, and `VITE_ICE_SERVERS` configures WebRTC ICE servers.
The backend's seed script requires `SEED_CONFIRM=yes`; remote MongoDB seeding
also requires the explicit `SEED_ALLOW_REMOTE=yes` opt-in.

</details>

### Start MongoDB and MinIO

Start a local MongoDB container:

```powershell
docker run --name gitverse-mongo -p 27017:27017 -d mongo
```

Create `backend/.env` from the example and configure MinIO's root access key
and secret using `S3_ACCESS_KEY` and `S3_SECRET_KEY`. Start the MinIO service
from the `backend/` directory:

```powershell
cd backend
Copy-Item .env.example .env
# Fill in S3_ACCESS_KEY and S3_SECRET_KEY in .env before starting MinIO.
docker compose up -d minio
```

MinIO's API is available at `http://localhost:9000` and its console at
`http://localhost:9001`. Create the bucket named by `S3_BUCKET` in the console
before seeding or pushing repository files.

### Install and run the apps

Finish configuring `backend/.env` with your local MongoDB URI, a JWT secret,
the frontend origin (`http://localhost:5173`), the MinIO endpoint
(`http://localhost:9000`), and the bucket and credentials you configured in
MinIO.

In one PowerShell terminal:

```powershell
cd backend
npm install
npm start
```

`npm start` launches the API on `PORT`, or port `3000` when `PORT` is unset.

In another terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

The Vite development server is normally available at
`http://localhost:5173`. Set `VITE_API_URL` to `http://localhost:3000` for
local development.

### Seed demo data

The seed script resets its previously seeded records before inserting demo
data. It refuses to run in production, requires local MongoDB by default, and
requires the configured S3 bucket to be available.

In a PowerShell terminal with the backend `.env` configured:

```powershell
cd backend
$env:SEED_CONFIRM = "yes"
npm run seed
```

The seeded demo account is `demo@seed.gitverse.dev` with password
`Password123!`. Avoid enabling remote seeding unless you intentionally want to
modify the database configured by `MONGODB_URI`.

## Deployment

| Component    | Current evidence                                                                                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend     | Hosted demo is on Vercel; `frontend/vercel.json` configures the SPA rewrite.                                                                                           |
| Backend API  | **TODO:** Confirm the deployed backend host. The code contains a Render URL in a CLI example, but no backend deployment configuration establishes the production host. |
| Database     | MongoDB is configured through `MONGODB_URI`. **TODO:** Confirm the deployed MongoDB host; the repository does not establish that it is MongoDB Atlas.                  |
| File storage | The application accepts an S3-compatible endpoint and includes local MinIO configuration. **TODO:** Confirm the production object-storage provider and endpoint.       |

## Roadmap / deferred work

- **Azure VM-based cloud setup:** Intentionally deferred; there is no Azure
  deployment configuration in the current project.
- **Publish `gitv` as a standalone npm package:** Deferred. The CLI is currently
  installed locally with `npm link` or the backend `npm run setup` script.

## Contributing

Issues and pull requests are welcome. For frontend changes, run the available
checks from `frontend/`:

```powershell
npm run lint
npm test
npm run build
```

Please keep changes focused and update the documentation when behavior or
setup changes.

## License

`backend/package.json` declares the ISC license. There is currently no root
`LICENSE` file.
## Author

[Siddhi Pandey](https://github.com/SiddhiPandey08)
