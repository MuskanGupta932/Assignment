# SDE Assignment - Auto-Generated CRUD + RBAC Platform

This repository contains a minimal but functional implementation:
- backend: Node.js + Express (file-based model persistence, dynamic CRUD route registration, RBAC)
- frontend: Vite + React (model builder UI + admin UI)

## How to run
1. Start backend:
   ```
   cd backend
   npm install
   npm start
   ```

2. Start frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```

Default ports:
- Backend: 5005
- Frontend: 5173

RBAC is enforced by passing HTTP headers:
- `x-role`: Admin | Manager | Viewer
- `x-userid`: string (used when models use `ownerField`)

This is a starter implementation suitable for extension:
- Add persistent DB (Postgres/Prisma)
- Add JWT auth
- Add migrations and schema validation
