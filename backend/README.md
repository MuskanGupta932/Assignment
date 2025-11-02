# Backend - SDE CRUD + RBAC (Node.js + Express)

## Setup
- Node.js >= 16
- Install:
  ```
  cd backend
  npm install
  ```
- Run:
  ```
  npm start
  ```
- Development:
  ```
  npm run dev
  ```

## Endpoints
- `POST /api/publishModel` - publish model JSON (body: model JSON)
- `GET /api/models` - list model definitions
- `GET /api/<modelName>s` - list records
- `POST /api/<modelName>s` - create record
- `GET /api/<modelName>s/:id` - get record
- `PUT /api/<modelName>s/:id` - update record
- `DELETE /api/<modelName>s/:id` - delete record

RBAC headers:
- `x-role`: Admin | Manager | Viewer
- `x-userid`: used for ownership checks when model.ownerField is set
