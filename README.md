# EventSync

EventSync is a full-stack event planning and collaboration platform built for teams that need to organize events, assign work, and keep decisions visible in one shared workspace.

The project combines a Spring Boot API, a React frontend, JWT-based authentication, and a MySQL database to support the full lifecycle of collaborative event execution.

## What It Does

- Creates and manages event workspaces with title, schedule, location, and status
- Supports user registration, login, and protected application routes
- Assigns tasks with priorities, deadlines, and progress tracking
- Invites collaborators and manages roles such as `ADMIN`, `EDITOR`, and `VIEWER`
- Keeps discussion attached to each event through threaded comments and replies
- Records an activity trail so teams can review changes and actions over time
- Gives each user a dashboard, invitation queue, personal task view, and account settings

## Tech Stack

- Frontend: React 18, Vite, React Router
- Backend: Spring Boot 3, Spring Security, Spring Data JPA, Bean Validation
- Authentication: JWT
- Database: MySQL 8
- Local infrastructure: Docker Compose

## Project Structure

```text
EventSync2/
|-- backend/      Spring Boot REST API
|-- frontend/     React + Vite client
|-- docker-compose.yml
|-- .env.example
`-- GR3_FSD_EVENTSYNC.pdf
```

## Core Workflows

### Authentication

- Register a new account
- Log in and receive a JWT token
- Access protected pages and API endpoints

### Event Operations

- Create, update, search, and delete events
- Track event status such as planned, ongoing, completed, and cancelled
- View event summaries from the main dashboard

### Team Collaboration

- Invite members by username or email
- Accept or reject event invitations
- Update member roles and remove members when needed

### Task Execution

- Create tasks inside an event
- Assign owners, priority, and due date
- Update task status across todo, in progress, blocked, and completed
- Review personal task workload from the "My Tasks" page

### Communication and Audit

- Post event comments and threaded replies
- Edit or delete comments where permitted
- Review activity history for accountability and change tracking

## Local Setup

### 1. Start MySQL

```bash
docker compose up -d mysql
```

The Docker setup exposes MySQL on `localhost:3307`. If you prefer your own MySQL instance, create a database named `eventsync` and update the values from `.env.example`.

### 2. Start the backend

```bash
cd backend
mvn spring-boot:run
```

The API runs on `http://localhost:8080`.

Default database settings are provided through `backend/src/main/resources/application.yml` and can be overridden with:

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

## API Areas

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/events`
- `POST /api/events`
- `GET /api/events/{eventId}`
- `GET /api/events/{eventId}/tasks`
- `POST /api/events/{eventId}/members/invite`
- `GET /api/tasks/my`

## Verification

- Backend: `mvn test`
- Frontend: `npm run build`

## Reference

The original project brief is included as [GR3_FSD_EVENTSYNC.pdf](GR3_FSD_EVENTSYNC.pdf).
