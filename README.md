# 👁️ EyesUp — Private Clinical Management

EyesUp is a high-performance digital platform for ophthalmological clinical management. Built as a
semi-modular monorepo, it enables healthcare facilities to manage patients, structured clinical visits, and
complex ocular data with enterprise-grade type safety.

---

## 🚀 Quick Navigation

[**Context**](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/docs/CONTEXT.md) |
[**Architecture**](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/docs/ARCHITECTURE.md) |
[**Guidelines**](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/docs/DEVELOPMENT_GUIDELINES.md)
| [**Data Model**](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/docs/DATA_MODEL.md) |
[**Decision Log**](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/docs/DECISIONS.md)

---

## 🛠 Tech Stack

- **Monorepo**: [Nx](https://nx.dev)
- **Backend**: NestJS + Prisma + PostgreSQL
- **Frontend**: React + Vite + TailwindCSS + TanStack Query
- **Shared**: Modular contracts (`@eyesup/contracts`) and database client (`@eyesup/db`)

---

## 🏗 Project Structure

```bash
eyesup/
├── apps/
│   ├── api/          # NestJS Backend (REST API)
│   └── web/          # React Frontend (SPA)
├── libs/
│   ├── contracts/    # Shared DTOs, Enums, and Interfaces
│   └── db/           # Prisma Schema and Generated Client
├── docs/             # Technical Documentation & Principles
└── prisma/           # DB Migrations & Seeding
```

---

## 🛠 Getting Started

### 1. Requirements

- Node.js (v18+)
- pnpm (v8+)
- Docker (for PostgreSQL)

### 2. Setup

```bash
pnpm install
docker-compose up -d  # Start Database
pnpm prisma:migrate:dev
```

### 3. Development

```bash
pnpm api:dev      # Start Backend
pnpm web:dev      # Start Frontend
```

### 4. Seed

```bash
pnpm db:seed:dev
```

---

© 2026-present EyesUp. All rights reserved.
