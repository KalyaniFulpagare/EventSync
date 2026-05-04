# EventSync Backend

Spring Boot backend for the EventSync collaborative event planning platform.

## Features

- JWT authentication with registration and login
- Event CRUD with owner and member roles
- Task creation, assignment, status tracking, and personal task view
- Event invitations, role updates, and member removal
- Comments and activity log per event
- User profile update and password change

## Run

1. Start MySQL and ensure a database named `eventsync` exists.

For the bundled Docker setup from the repo root:

```bash
docker compose up -d mysql
```

If you are using a local MySQL service instead, configure `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` to match it.

```bash
cd backend
mvn spring-boot:run
```

Backend runs on `http://localhost:8080`.

## Main API Areas

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/users/me`
- `GET /api/events`
- `POST /api/events`
- `GET /api/tasks/my`
