<<<<<<< HEAD
# TaskHub Backend

Node.js/Express REST API for TaskHub. Tasks are stored in PostgreSQL.

## Requirements
- Docker Desktop with Docker Compose
- Git

## Run locally
1. Copy `.env.example` to `.env`.
2. Change `DB_PASSWORD` to a strong local password.
3. Run `docker compose up --build -d`.
4. Test `http://localhost:3000/api/health`.
5. Stop with `docker compose down`. Data remains in the named Docker volume.
6. To intentionally delete the database data, run `docker compose down -v`.

## Environment variables
- `PORT`: API port (default 3000)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`: PostgreSQL connection
- `ALLOWED_ORIGINS`: comma-separated exact frontend origins; do not use `*`

## API endpoints
- `GET /api/health`
- `GET /api/tasks`
- `POST /api/tasks` with `{ "title": "Example task" }`
- `PATCH /api/tasks/:id` with `{ "done": true }`
- `DELETE /api/tasks/:id`

The health and task responses include the hostname of the API instance.
Never commit `.env` or real credentials.
=======
# taskhub-backend
>>>>>>> bd7bed0233892aad53261904b1368fb77244f680
