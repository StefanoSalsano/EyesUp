# 🏗️ ARCHITECTURE — EyesUp

## Stack Tecnologico

### Backend (`apps/api`)

| Layer | Tecnologia | Note |
|-------|------------|------|
| **Framework** | NestJS 11 | Architettura modulare, DI nativa |
| **ORM** | Prisma 6 | Type-safe queries, migrazioni versionate |
| **Database** | PostgreSQL | Containerizzato via Docker |
| **Autenticazione** | Passport + JWT | Access token (24h) + refresh token hashato |
| **Validazione** | class-validator + Joi | DTO validation + env validation |
| **Email** | @nestjs-modules/mailer + Handlebars | Template HTML per notifiche |
| **Documentazione API** | Swagger/OpenAPI | Auto-generata da decoratori |

### Frontend (`apps/web`)

| Layer | Tecnologia | Note |
|-------|------------|------|
| **Framework** | React 19 | Functional components + Hooks |
| **Bundler** | Vite 7 | HMR veloce, build ottimizzata |
| **Routing** | React Router 6 | Loader-based data fetching |
| **State/Cache** | TanStack Query 5 | Server state management, infinite queries |
| **HTTP Client** | Axios | Interceptor per refresh token automatico |
| **Styling** | TailwindCSS 4 + SCSS | Utility-first + moduli SCSS |
| **Forms** | React Hook Form + Zod | Validazione schema-based |
| **i18n** | i18next | Multilingua |

### Monorepo & Tooling

| Tool | Scopo |
|------|-------|
| **Nx 21** | Orchestrazione build, caching, task runner |
| **pnpm** | Package manager (workspace) |
| **TypeScript 5.9** | Type-safety end-to-end |
| **ESLint + Prettier** | Linting e formatting |
| **Jest + Vitest** | Testing backend/frontend |

---

## Struttura delle Cartelle

```
eyesup/
├── apps/
│   ├── api/                    # Backend NestJS
│   │   └── src/
│   │       ├── app/
│   │       │   ├── modules/    # Feature modules
│   │       │   │   ├── auth/   # Login, JWT, refresh, reset password
│   │       │   │   ├── patients/ # CRUD pazienti
│   │       │   │   ├── items/  # Template items (list, picker, input, text)
│   │       │   │   └── mail/   # Servizio email + templates HBS
│   │       │   └── dto/        # DTO comuni (pagination, etc.)
│   │       └── config/         # Validazione env
│   │
│   ├── api-e2e/                # Test E2E backend
│   │
│   └── web/                    # Frontend React
│       └── src/
│           └── app/
│               ├── api/        # API client layer
│               │   ├── http/   # Axios instance + QueryClient
│               │   ├── patients.api.ts
│               │   └── items.api.ts
│               ├── auth/       # Token storage utilities
│               ├── components/ # UI components riutilizzabili
│               ├── context/    # React Context providers
│               ├── hooks/      # Custom hooks (usePatients, useItems, etc.)
│               ├── layout/     # AppLayout, sidebar, header
│               ├── pages/      # Page components per route
│               │   ├── AuthPages/
│               │   └── Dashboard/
│               │       ├── Patients/
│               │       └── Items/
│               └── router/     # React Router config + loaders
│
├── libs/
│   ├── contracts/              # Tipi condivisi FE ↔ BE
│   │   └── src/
│   │       ├── patient/        # PatientResponseDto, etc.
│   │       ├── item/           # ItemTreeResponseDto, etc.
│   │       └── types/          # Pagination, generici
│   │
│   └── db/                     # Database layer
│       └── src/lib/
│           ├── db.module.ts    # NestJS module
│           ├── prisma.service.ts  # PrismaClient wrapper
│           └── prisma.types.ts    # Tipi estesi con pagination
│
├── prisma/
│   ├── schema.prisma           # Schema database
│   ├── migrations/             # Migrazioni SQL versionate
│   ├── seed.ts                 # Seeding iniziale
│   └── seeds/                  # Dati di seed
│
├── docker/                     # Docker Compose per dev/preview
└── resources/                  # Risorse statiche
```

---

## Flusso dei Dati Principali

### 1. Autenticazione

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant FE as Frontend
    participant BE as Backend API
    participant DB as PostgreSQL

    U->>FE: Login (email, password)
    FE->>BE: POST /auth/login
    BE->>DB: Verifica credenziali (argon2)
    DB-->>BE: User record
    BE->>BE: Genera JWT access + refresh
    BE->>DB: Salva refreshToken hashato
    BE-->>FE: { accessToken, refreshToken }
    FE->>FE: Salva in localStorage
    FE-->>U: Redirect a Dashboard
```

### 2. Refresh Token (Auto-Retry)

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant AX as Axios Interceptor
    participant BE as Backend

    FE->>BE: GET /patients (accessToken scaduto)
    BE-->>AX: 401 Unauthorized
    AX->>BE: POST /auth/refresh { refreshToken }
    BE-->>AX: { newAccessToken, newRefreshToken? }
    AX->>AX: Aggiorna localStorage
    AX->>BE: Retry GET /patients (nuovo token)
    BE-->>FE: Dati pazienti
```

### 3. CRUD Pazienti (esempio)

```mermaid
flowchart LR
    subgraph Frontend
        A[usePatients hook] --> B[patients.api.ts]
        B --> C[Axios http]
    end

    subgraph Backend
        D[PatientsController] --> E[PatientsService]
        E --> F[PrismaService]
    end

    C -- "HTTP/REST" --> D
    F --> G[(PostgreSQL)]
```

### 4. Template Clinici (Item Tree)

```mermaid
flowchart TD
    TV[TemplateVersion] --> ID[ItemDef padre]
    ID --> ID2[ItemDef figlio]
    ID2 --> VD[ValueDef]
    VD --> D[Dictionary - opzionale]
    
    V[Visit] --> TV
    V --> CV[ClinicalValue]
    CV --> VD
```

---

## Pattern Architetturali Usati

### Backend

| Pattern | Dove | Descrizione |
|---------|------|-------------|
| **Modular Architecture** | `modules/*` | Ogni feature è un modulo NestJS indipendente |
| **Repository Pattern** | `PrismaService` | Accesso dati centralizzato, iniettato via DI |
| **DTO/Validation** | `dto/*.dto.ts` | Separazione input/output con class-validator |
| **Guard Pattern** | `JwtAuthGuard` | Protezione route basata su JWT |
| **Strategy Pattern** | `JwtAccessStrategy` | Passport strategy per validazione token |

### Frontend

| Pattern | Dove | Descrizione |
|---------|------|-------------|
| **Custom Hooks** | `hooks/*` | Logica riutilizzabile (usePatients, useItems) |
| **API Layer** | `api/*.api.ts` | Separazione chiamate HTTP dalla UI |
| **Container/Presenter** | Pages vs Components | Pages = smart, Components = dumb/UI |
| **Route Loaders** | `router/loader/*` | Data fetching pre-render (React Router) |
| **Interceptor Pattern** | `axios.ts` | Gestione automatica token/refresh/401 |
| **Query Invalidation** | TanStack Query | Cache invalidation su mutation |

### Shared

| Pattern | Dove | Descrizione |
|---------|------|-------------|
| **Contracts/DTOs** | `libs/contracts` | Single source of truth per tipi FE↔BE |
| **Monorepo Libs** | `libs/*` | Codice condiviso con dependency graph Nx |

---

## Punti Critici di Performance

### 🔴 Alto Impatto

| Area | Problema | Mitigazione Attuale |
|------|----------|---------------------|
| **ClinicalValue table** | Può crescere esponenzialmente (N pazienti × M visite × K valori × 2 occhi) | Indici su `visitId`, `patientId`, `valueDefId` |
| **Item Tree queries** | Query ricorsive per albero template gerarchico | Endpoint dedicato `GET /items/tree` con eager loading |
| **Infinite scroll pazienti** | Load di grosse liste | `useInfiniteQuery` con paginazione cursor-based |

### 🟡 Medio Impatto

| Area | Problema | Mitigazione Attuale |
|------|----------|---------------------|
| **JWT refresh single-flight** | Race condition su 401 multipli | Queue con flush in `axios.ts` |
| **Prisma connection pool** | Limiti connessioni PostgreSQL | Config implicita Prisma (default pool) |
| **Bundle size frontend** | Librerie pesanti (FullCalendar, ApexCharts) | Code splitting via Vite (lazy routes) |

### 🟢 Ottimizzato

| Area | Soluzione |
|------|-----------|
| **Query caching FE** | TanStack Query con `staleTime: 60s` |
| **HMR sviluppo** | Vite + SWC per reload veloce |
| **Build caching** | Nx remote/local cache |
| **DB query logging** | Abilitabile via `PRISMA_LOG_LEVEL=query` |

---

## Diagramma Architetturale Generale

```mermaid
flowchart TB
    subgraph Client["🌐 Browser"]
        UI[React App]
        TQ[TanStack Query Cache]
        AX[Axios + Interceptors]
    end

    subgraph API["⚙️ Backend NestJS"]
        CTRL[Controllers]
        SVC[Services]
        GUARDS[JWT Guards]
        PRISMA[Prisma Service]
    end

    subgraph Data["🗄️ Data Layer"]
        PG[(PostgreSQL)]
        MAIL[SMTP Server]
    end

    UI --> TQ
    TQ --> AX
    AX -- "REST API" --> GUARDS
    GUARDS --> CTRL
    CTRL --> SVC
    SVC --> PRISMA
    PRISMA --> PG
    SVC --> MAIL

    subgraph Shared["📦 Libs"]
        CONTRACTS[contracts - DTOs]
        DB[db - Prisma Module]
    end

    API --> CONTRACTS
    UI --> CONTRACTS
    API --> DB
```

---

## Comandi di Sviluppo Essenziali

```bash
# Avvio completo (API + Web)
pnpm dev

# Solo backend
pnpm api:dev

# Solo frontend
pnpm web:dev

# Database
pnpm db:up:dev          # Start PostgreSQL container
pnpm prisma:migrate:dev # Esegui migrazioni
pnpm prisma:studio:dev  # GUI database

# Test
pnpm be:test            # Test backend
pnpm nx test web        # Test frontend
```
