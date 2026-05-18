<div align="center">

# 👁️ EyesUp

**Piattaforma digitale di gestione clinica oftalmologica**

[![CI — Development](https://github.com/Goon-Italia-Srl/EyesUp/actions/workflows/ci-development.yml/badge.svg?branch=development)](https://github.com/Goon-Italia-Srl/EyesUp/actions/workflows/ci-development.yml)
[![Deploy → Staging](https://github.com/Goon-Italia-Srl/EyesUp/actions/workflows/deploy-staging.yml/badge.svg?branch=staging)](https://github.com/Goon-Italia-Srl/EyesUp/actions/workflows/deploy-staging.yml)
[![Node](https://img.shields.io/badge/node-22.x-brightgreen?logo=node.js)](https://nodejs.org)
[![pnpm](https://img.shields.io/badge/pnpm-10.x-f69220?logo=pnpm)](https://pnpm.io)
[![NestJS](https://img.shields.io/badge/NestJS-11.x-e0234e?logo=nestjs)](https://nestjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma)](https://prisma.io)
[![License](https://img.shields.io/badge/license-Proprietary-red)](#)

</div>

---

EyesUp è una piattaforma clinica ad alte prestazioni per la gestione ambulatoriale in ambito oftalmologico. Costruita come **monorepo semi-modulare** basato su Nx, permette alle strutture sanitarie di gestire pazienti, visite cliniche strutturate e dati oculistici complessi con type-safety di livello enterprise.

---

## 📚 Documentazione

| Documento | Descrizione |
|-----------|-------------|
| [CONTEXT.md](docs/CONTEXT.md) | Dominio clinico e obiettivi del prodotto |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architettura tecnica e scelte progettuali |
| [DATA_MODEL.md](docs/DATA_MODEL.md) | Schema dati e modello Prisma |
| [DEVELOPMENT_GUIDELINES.md](docs/DEVELOPMENT_GUIDELINES.md) | Convenzioni e linee guida per lo sviluppo |
| [DECISIONS.md](docs/DECISIONS.md) | Log delle decisioni architetturali (ADR) |
| [FLOWS.md](docs/FLOWS.md) | Flussi applicativi chiave |

---

## 🛠 Tech Stack

### Backend
| Tecnologia | Versione | Ruolo |
|------------|----------|-------|
| [NestJS](https://nestjs.com) | 11.x | Framework REST API |
| [Prisma](https://prisma.io) | 6.x | ORM + Migrations |
| [PostgreSQL](https://postgresql.org) | 16.x | Database relazionale |
| [Jest](https://jestjs.io) | 30.x | Unit & integration testing |
| [Passport JWT](https://www.passportjs.org) | — | Autenticazione |

### Frontend
| Tecnologia | Versione | Ruolo |
|------------|----------|-------|
| [React](https://react.dev) | 19.x | UI framework |
| [Vite](https://vitejs.dev) | 7.x | Build tool |
| [TailwindCSS](https://tailwindcss.com) | 4.x | Utility-first CSS |
| [TanStack Query](https://tanstack.com/query) | 5.x | Server state management |
| [React Hook Form](https://react-hook-form.com) | 7.x | Form management |
| [Zod](https://zod.dev) | 4.x | Validazione schema |

### Infrastruttura & Tooling
| Tecnologia | Ruolo |
|------------|-------|
| [Nx](https://nx.dev) | Monorepo orchestration + task caching |
| [pnpm](https://pnpm.io) | Package manager |
| [Docker Compose](https://docs.docker.com/compose) | Ambiente locale (DB) |
| [PM2](https://pm2.keymetrics.io) | Process manager in produzione |
| [GitHub Actions](https://github.com/features/actions) | CI/CD pipeline |

---

## 🏗 Struttura del Progetto

```
eyesup/
├── apps/
│   ├── api/              # NestJS Backend (REST API)
│   └── web/              # React Frontend (SPA)
├── libs/
│   ├── contracts/        # DTOs, Enum e Interfacce condivise
│   └── db/               # Prisma Schema e Client generato
├── prisma/               # Migrations & Seeding
├── docker/               # Docker Compose per ambienti locali
├── docs/                 # Documentazione tecnica e ADR
└── .github/
    └── workflows/        # Pipeline CI/CD
        ├── ci-development.yml   # Build + Test → branch development
        ├── deploy-staging.yml   # Test + Deploy → branch staging
        └── deploy.yml           # Deploy → produzione
```

---

## 🚦 Pipeline CI/CD

```
development ──► [CI] Build + Test ──────────────────────► (nessun deploy)
    │
    └─► staging ──► [CI] Build + Test ──► [Deploy] Staging Server
                                                │
                                           main ──► [Deploy] Produzione
```

| Branch | Workflow | Cosa fa |
|--------|----------|---------|
| `development` | `ci-development.yml` | Build API + Unit Test BE |
| `staging` | `deploy-staging.yml` | Build + Test + Deploy su staging |
| `main` | `deploy.yml` | Deploy in produzione |

---

## ⚡ Getting Started

### Prerequisiti

- **Node.js** v22+ (usa `.nvmrc`: `nvm use`)
- **pnpm** v10+ (`npm i -g pnpm`)
- **Docker** (per il database locale)

### 1. Installazione

```bash
# Clona il repository
git clone git@github.com:Goon-Italia-Srl/EyesUp.git
cd EyesUp

# Installa le dipendenze
pnpm install
```

### 2. Setup Database

```bash
# Avvia il container PostgreSQL
pnpm db:up:dev

# Applica le migrazioni
pnpm prisma:migrate:dev

# (Opzionale) Popola il DB con i dati di seed
pnpm db:seed:dev
```

### 3. Sviluppo

```bash
# Avvia backend e frontend in parallelo
pnpm dev

# Oppure separatamente
pnpm api:dev   # Backend  → http://localhost:3000
pnpm web:dev   # Frontend → http://localhost:4200
```

### 4. Test Backend

```bash
# Esegui i test (richiede DB di test attivo)
pnpm be:test

# Modalità watch
pnpm be:test:watch
```

---

## 🔑 Variabili d'Ambiente

Il progetto usa file `.env` separati per ogni ambiente:

| File | Ambiente |
|------|----------|
| `.env.development` | Sviluppo locale |
| `.env.test` | Test automatizzati |
| `.env.staging` | Staging (caricato da GitHub Secret) |
| `.env.production` | Produzione |

> **Nota:** I file `.env.*` non sono committati nel repository ad eccezione di `.env.test`. Per il setup iniziale, contatta il team o consulta il documento [CONTEXT.md](docs/CONTEXT.md).

---

## 📋 Script Utili

```bash
# ─── Database ──────────────────────────────────────────────
pnpm db:up:dev            # Avvia il container PostgreSQL (dev)
pnpm db:down:dev          # Ferma il container PostgreSQL (dev)
pnpm db:reset:seed:dev    # Reset completo DB + seed
pnpm db:dump:dev          # Esporta un dump del DB locale
pnpm db:restore:dev       # Ripristina il DB da dump

# ─── Prisma ────────────────────────────────────────────────
pnpm prisma:migrate:dev   # Applica le migrazioni in sviluppo
pnpm prisma:studio:dev    # Apre Prisma Studio nel browser

# ─── Build ─────────────────────────────────────────────────
pnpm build                # Build di tutti i progetti Nx

# ─── Qualità del codice ────────────────────────────────────
pnpm lint                 # Linting (ESLint)
pnpm format               # Formattazione (Prettier)
```

---

<div align="center">

© 2026-present **EyesUp** — Goon Italia Srl. Tutti i diritti riservati.

</div>
