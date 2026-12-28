# CampusConnect

A MERN-stack campus lost-and-found portal.

## Planned Features
- User registration and login
- Report lost and found items
- Browse, search and filter listings
- Submit ownership claims
- Track item status
- Admin moderation

## Technology Stack
- MongoDB
- Express.js
- React.js
- Node.js

## Getting Started

Install dependencies for each application:

```bash
npm install --prefix client
npm install --prefix server
```

Copy `client/.env.example` to `client/.env` and `server/.env.example` to
`server/.env` when local environment configuration is needed. The example
values are for local development only.

Run the applications in separate terminals:

```bash
npm --prefix client run dev
npm --prefix server run dev
```

The API health check is available at `http://localhost:5000/api/v1/health`.
