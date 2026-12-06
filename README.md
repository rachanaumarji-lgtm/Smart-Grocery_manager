# Smart Grocery Manager

Smart Grocery Manager is a full-stack grocery and
pantry management application designed to simplify
shopping, track inventory and reduce food waste.

## Features

- JWT-based authentication
- Household creation and sharing
- Grocery list creation and management
- Checkable grocery list entries
- Preferred aisle grouping
- Pantry inventory management
- Per-lot expiry tracking
- FEFO stock consumption
- Low-stock and expiry suggestions
- Recipe ingredient availability
- Recipe-to-grocery-list integration
- Receipt OCR and barcode lookup stub
- Transactional receipt import
- Grocery price history
- Normalized price comparison
- Store price comparison
- Automatic daily grocery digests
- Progressive Web Application support
- Automated tests
- Docker-based deployment

## Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts

### Backend

- NestJS
- Prisma ORM
- PostgreSQL
- JWT
- bcrypt
- BullMQ
- Redis

### Scanner Service

- Python
- FastAPI
- Uvicorn

### Development and Deployment

- Docker
- Docker Compose
- GitHub Actions
- Jest
- Vitest
- Pytest

## Architecture

```mermaid
flowchart TD
    U[User] --> W[Next.js PWA]
    W --> A[NestJS REST API]
    A --> P[PostgreSQL]
    A --> R[Redis and BullMQ]
    A --> F[FastAPI Scanner]
    R --> D[Daily Digest Worker]
    D --> P
```

## Project Structure

```text
Smart-Grocery-Manager/
├── backend/
│   ├── prisma/
│   ├── src/
│   └── Dockerfile
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── public/
│   ├── tests/
│   └── Dockerfile
├── scanner-service/
│   ├── main.py
│   ├── test_main.py
│   ├── requirements.txt
│   └── Dockerfile
├── docs/
├── .github/workflows/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Docker Desktop
- Git

### Installation

Clone the repository:

```bash
git clone <repository-url>
cd Smart-Grocery-Manager
```

Copy `.env.example` to `.env`.

Replace the example PostgreSQL password and JWT
secret with secure values.

Use a URL-safe PostgreSQL password for the supplied
database connection configuration.

Start all services:

```bash
docker compose up -d --build
```

Check the containers:

```bash
docker compose ps
```

## Application URLs

| Service | URL |
|---|---|
| Website | http://localhost:3000 |
| Backend health | http://localhost:4000/api/health |
| Scanner health | http://localhost:8000/health |
| Scanner documentation | http://localhost:8000/docs |

## Usage

1. Register a new account.
2. Log in to the application.
3. Create a household.
4. Create grocery items and inventory lots.
5. Create grocery lists and add items.
6. Track stock quantities and expiry dates.
7. View price history and store comparisons.
8. Generate or view daily grocery digests.

Additional recipe, receipt and household operations
are available through the REST API.

## Daily Digest

BullMQ schedules a daily grocery digest at
7 AM Asia/Kolkata time.

The worker identifies:

- Expired inventory lots
- Items expiring within seven days
- Low-stock grocery items

Daily digests are saved in PostgreSQL.

The API and Redis must be available for scheduled
processing.

## Receipt Scanner

The FastAPI scanner is a demonstration stub.
It returns sample receipt data and supports a
small sample barcode database.

Receipt data requires review before import.

It does not perform production-grade OCR.

## PWA Support

The frontend includes:

- Web application manifest
- Application icons
- Service worker
- Installable application support
- Offline fallback page

Authenticated grocery data is not cached for
offline editing.

## Running Tests

### Backend

```bash
cd backend
npm ci
npx prisma generate
npm test -- --runInBand
```

### Frontend

```bash
cd frontend
npm ci
npm test
npx eslint .
npm run build
```

### Scanner

```bash
cd scanner-service
python -m pip install -r requirements-dev.txt
python -m pytest -v
```

## Security

- JWT authentication
- bcrypt password hashing
- Household-level authorization
- Input validation
- API rate limiting
- Security headers
- Receipt upload restrictions
- Environment-based configuration

Secrets must never be committed to Git.

## Stopping the Application

```bash
docker compose down
```

Database and Redis volumes are preserved.

## Documentation

- [API Reference](docs/API.md)
- [Testing Guide](docs/TESTING.md)
- [Security Notes](docs/SECURITY.md)

## Limitations

- OCR and barcode lookup are demonstration stubs.
- Offline editing and synchronization are not implemented.
- Scheduled processing requires running services.
- Rate limiting uses the API's local tracker storage.
- Production hosting requires HTTPS and additional
  security configuration.

## Project Purpose

This project demonstrates full-stack development,
database management, background job scheduling,
REST APIs, progressive web applications and
containerized deployment.