# CampusConnect – Campus Lost & Found Portal

CampusConnect is a web-based campus lost-and-found platform that helps students report lost or found belongings, browse item listings, submit claims, and receive notifications about claim decisions.

The project was developed as a full-stack application using React, Node.js, Express, PostgreSQL, and Prisma ORM.

## Features

- **Authentication:** Student registration and login using JWT authentication.
- **Dashboard:** Overview of listings and quick access to application features.
- **Lost & Found Reporting:** Create listings for lost and found belongings.
- **Browse Items:** Search and filter available listings.
- **Item Details:** View descriptions and locations of reported belongings.
- **Claims Management:** Submit claims and approve or reject claims as the listing owner.
- **Notifications:** View notifications and track read/unread status.
- **Profile Management:** View account information and log out.
- **Protected Routes:** Restrict authenticated application pages to logged-in users.

## Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 18 |
| ORM | Prisma 7 |
| Authentication | JWT, bcryptjs |
| Development tools | Git, GitHub, CodeZero, VS Code |

## Application Architecture

CampusConnect follows a client-server architecture.

```text
React Frontend (Vite)
        |
        | HTTP / REST API
        | JWT Authentication
        v
Node.js + Express Backend
        |
        | Prisma ORM
        v
PostgreSQL Database
```

The frontend communicates with the backend through REST API endpoints under `/api/v1`.

### Main API Modules

- `/api/v1/health` – Backend health check.
- `/api/v1/auth` – Registration, login, and authenticated user information.
- `/api/v1/items` – Lost and found item listings.
- `/api/v1/claims` – Claim submission and claim decisions.
- `/api/v1/notifications` – User notifications.

## Project Structure

```text
CampusConnect/
├── client/
│   └── src/
│       ├── App.jsx
│       └── index.css
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── lib/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Installation and Execution

### Prerequisites

Install the following:

- Node.js and npm
- PostgreSQL 18
- Git

### 1. Clone the repository

```bash
git clone https://github.com/abhiark01/CampusConnect.git
cd CampusConnect
```

### 2. Configure the backend

Install dependencies:

```bash
npm install --prefix server
```

Create `server/.env` using `server/.env.example` as a template.

Configure:

```env
PORT=5000
DATABASE_URL=postgresql://campusconnect_app:YOUR_PASSWORD@127.0.0.1:5432/campusconnect?schema=public
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
```

Create the PostgreSQL database and configure the database role and password to match your connection string.

Apply Prisma migrations:

```bash
cd server
npx prisma migrate deploy
npx prisma generate
cd ..
```

Start the backend:

```bash
npm --prefix server run dev
```

The backend runs at:

`http://localhost:5000`

Health check:

`http://localhost:5000/api/v1/health`

### 3. Configure the frontend

Install dependencies:

```bash
npm install --prefix client
```

Create `client/.env` using `client/.env.example` as a template.

Set:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Start the frontend:

```bash
npm --prefix client run dev
```

Open the local Vite URL displayed in the terminal, usually:

`http://localhost:5173`

## Screenshots and Demonstration

Suggested screenshots:

1. Login and registration pages.
2. Main dashboard.
3. Lost/found item reporting form.
4. Browse items and search filters.
5. Item details and claim submission.
6. Claim approval/rejection.
7. Notifications and profile.

Embed screenshots here:

```markdown
![CampusConnect Dashboard](screenshots\dashboard.png)
![Browse Items](screenshots\browse-items.png)
![Claims Management](screenshots\claims.png)
```

**Demonstration video:** [Add your demonstration video link here]

## Testing and Verification

The following checks were completed:

| Verification | Result |
|---|---|
| Frontend dependency installation | Passed |
| Frontend production build | Passed |
| Backend syntax check | Passed |
| Student registration and login | Manually tested |
| Lost/found item reporting | Manually tested |
| Item browsing and search | Manually tested |
| Claims using two student accounts | Manually tested |
| Claim approval/rejection | Manually tested |
| Notifications | Manually tested |
| Profile and logout | Manually tested |

Frontend build command:

```bash
npm run build --prefix client
```

Backend syntax check:

```bash
npm --prefix server run check
```

No frontend automated test script is currently defined.

## Known Limitations

- The backend's `mine=true` item query currently returns only open items. Consequently, My Activity cannot display claimed or resolved listings through that query.
- The frontend implementation is primarily consolidated in `client/src/App.jsx` and `client/src/index.css`, rather than separated into individual page, service, and context modules.

## CodeZero Usage Experience

CodeZero was used as an AI-assisted development tool during the frontend implementation.

Specific development activities included:

1. **Repository analysis:** Inspected the existing CampusConnect project structure and reviewed the frontend and backend organization.
2. **Development planning:** Prepared a frontend MVP implementation plan based on the existing application and API contracts.
3. **Frontend implementation:** Used CodeZero to implement the React frontend, including authentication, protected routes, dashboard, and item browsing.
4. **Feature integration:** Implemented lost/found reporting, item details, claim submission, claim decisions, notifications, profile, and logout using the existing backend API routes.
5. **Build and verification:** Used CodeZero to implement the changes and verify the frontend production build and backend syntax checks.

CodeZero helped accelerate implementation while retaining the existing PostgreSQL and Prisma backend architecture.

## Repository

GitHub: https://github.com/abhiark01/CampusConnect

---

**CampusConnect – Making lost and found belongings easier to reconnect with their owners.**