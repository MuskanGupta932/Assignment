# Frontend - Admin UI (Vite + React)

## Setup
```
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173

Notes:
- The frontend talks to backend at http://localhost:5000 by default.
- Use the Model Builder to create and publish models.
- Use the Admin UI to create/list/delete records. RBAC is simulated via request headers `x-role` and `x-userid`.
