# 🧭 DECISIONS — EyesUp

> Registro delle decisioni architetturali (ADR - Architecture Decision Record).
> Formato append-only: nuove decisioni vanno aggiunte in fondo.

---

## ADR-001: Monorepo con Nx

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Il progetto richiede frontend React e backend NestJS con codice condiviso (tipi, DTOs).

**Decisione**:
Utilizzare Nx come monorepo manager.

**Alternative considerate**:
- Repository separati per FE e BE
- Turborepo
- Lerna

**Conseguenze**:
- ✅ Condivisione codice via `libs/contracts` e `libs/db`
- ✅ Build caching e task orchestration
- ✅ Generatori per scaffolding
- ⚠️ Curva di apprendimento per nuovi sviluppatori
- ⚠️ Dipendenza da ecosistema Nx

---

## ADR-002: NestJS per Backend

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Necessità di un framework backend TypeScript con struttura modulare.

**Decisione**:
Utilizzare NestJS come framework backend.

**Alternative considerate**:
- Express.js puro
- Fastify
- tRPC

**Conseguenze**:
- ✅ Architettura modulare nativa
- ✅ Dependency injection built-in
- ✅ Decoratori per routing, validazione, Swagger
- ✅ Integrazione nativa con Prisma
- ⚠️ Overhead per API semplici
- ⚠️ Verbosità boilerplate

---

## ADR-003: Prisma come ORM

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Necessità di accesso type-safe al database PostgreSQL.

**Decisione**:
Utilizzare Prisma ORM.

**Alternative considerate**:
- TypeORM
- Knex.js
- Raw SQL

**Conseguenze**:
- ✅ Type-safety end-to-end
- ✅ Migrazioni versionate
- ✅ Prisma Studio per debugging
- ✅ Extension per paginazione (`@borscht/prisma-extension-pagination`)
- ⚠️ Query complesse richiedono raw SQL
- ⚠️ Generazione client richiede step separato

---

## ADR-004: JWT con Refresh Token

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Sistema di autenticazione stateless con sessioni lunghe.

**Decisione**:
- Access token JWT (24h)
- Refresh token JWT (30 giorni) con rotation
- Refresh token hashato in DB (SHA256)

**Alternative considerate**:
- Session-based authentication
- Solo access token con refresh via cookie HttpOnly
- OAuth2 completo

**Conseguenze**:
- ✅ Stateless per scalabilità
- ✅ Revoca granulare dei refresh token
- ✅ Rotation previene replay attack
- ⚠️ Token in localStorage (XSS risk)
- ⚠️ Complessità gestione 401 frontend

---

## ADR-005: Argon2id per Password Hashing

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Migrazione da sistema legacy con bcrypt.

**Decisione**:
- Nuove password: Argon2id
- Password legacy: verificate con bcrypt, poi re-hashate con Argon2id

**Alternative considerate**:
- Continuare con bcrypt
- Forzare reset password a tutti gli utenti

**Conseguenze**:
- ✅ Algoritmo più sicuro (vincitore Password Hashing Competition)
- ✅ Migrazione trasparente
- ⚠️ Doppia dipendenza (argon2 + bcryptjs) durante transizione

---

## ADR-006: Template Clinici Versionati

**Data**: (pre-esistente alla documentazione)

**Contesto**:
I template clinici devono poter evolvere senza invalidare dati storici.

**Decisione**:
- `TemplateVersion` come contenitore versionato
- `Visit.templateVersionId` come snapshot della versione usata
- `Build.templateVersionId` come template attivo per nuove visite

**Alternative considerate**:
- Template senza versioning (modifiche in-place)
- Copia completa del template per ogni visita

**Conseguenze**:
- ✅ Immutabilità storica garantita
- ✅ Modifiche template non alterano visite passate
- ⚠️ Complessità gestione versioni
- ⚠️ Necessità di migrare strutture quando cambiano template

---

## ADR-007: EyeSide/EyeScope per Dati Oftalmici

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Dati clinici oftalmici richiedono distinzione occhio destro/sinistro.

**Decisione**:
- `EyeSide` enum: `none | left | right` - per ClinicalValue
- `EyeScope` enum: `single | double` - per ItemDef

**Alternative considerate**:
- Campo stringa libero
- Due record separati per dx/sx
- Campo nullable eye

**Conseguenze**:
- ✅ Semantica chiara nel dominio
- ✅ Supporto sia misurazioni singole che bilaterali
- ⚠️ Complessità UI per gestire entrambi i casi

---

## ADR-008: TanStack Query per State Management

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Gestione dello stato server-side nel frontend.

**Decisione**:
Utilizzare TanStack Query (React Query) per:
- Caching automatico
- Infinite queries (paginazione)
- Background refetching

**Alternative considerate**:
- Redux + RTK Query
- SWR
- Zustand + fetch manuale

**Conseguenze**:
- ✅ Gestione cache automatica
- ✅ Infinite scroll out-of-the-box
- ✅ DevTools per debugging
- ⚠️ Learning curve specifica
- ⚠️ Invalidation strategy richiede attenzione

---

## ADR-009: React Router con Loaders

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Data fetching coordinato con navigation.

**Decisione**:
Utilizzare React Router v6 con loader functions per:
- Pre-fetch data prima del render
- Route protection (`protectedLoader`, `guestLoader`)

**Alternative considerate**:
- Fetch in useEffect
- Suspense + use hook
- Next.js con getServerSideProps

**Conseguenze**:
- ✅ Data disponibile al primo render
- ✅ Protezione route centralizzata
- ⚠️ Accoppiamento loader-route

---

## ADR-010: Axios con Interceptor Pattern

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Gestione automatica autenticazione e refresh token.

**Decisione**:
- Axios instance centralizzata (`http`)
- Request interceptor: attach Bearer token
- Response interceptor: handle 401 + auto-refresh + retry

**Alternative considerate**:
- Fetch API nativo
- Wrapper custom leggero
- GraphQL client

**Conseguenze**:
- ✅ Gestione 401 trasparente
- ✅ Single-flight refresh (evita race condition)
- ✅ Retry automatico requests fallite
- ⚠️ Complessità interceptor

---

## ADR-011: Contracts Library per Tipi Condivisi

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Type-safety end-to-end tra frontend e backend.

**Decisione**:
Libreria `@eyesup/contracts` in `libs/contracts` con:
- Response DTOs
- Enums condivisi
- Tipi paginazione

**Alternative considerate**:
- OpenAPI codegen
- tRPC
- Duplicazione tipi

**Conseguenze**:
- ✅ Single source of truth
- ✅ Errori di tipo a compile time
- ⚠️ Richiede sync manuale BE/FE
- ⚠️ Non copre request DTOs (solo response)

---

## ADR-012: Cascade Delete su Build

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Comportamento quando una Build (struttura sanitaria) viene eliminata.

**Decisione**:
`onDelete: Cascade` per User e Patient relativi alla Build.

**Alternative considerate**:
- Soft delete
- Orphan records
- Blocco eliminazione se dati presenti

**Conseguenze**:
- ✅ Pulizia automatica dati
- ⚠️ **RISCHIO**: eliminazione Build elimina TUTTI i dati clinici
- ⚠️ Nessuna possibilità di recovery
- 🔮 **FUTURO**: considerare soft-delete o blocco

---

## ADR-013: Replace-All Strategy per Values Update

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Aggiornamento dei ValueDef di un ItemDef.

**Decisione**:
In update, se `values` presente:
1. Delete all existing ValueDef
2. Create new ValueDef

**Alternative considerate**:
- Patch singoli values per ID
- Merge strategy
- Immutable values

**Conseguenze**:
- ✅ Logica semplice
- ✅ Transazionale
- ⚠️ Perdità ID originali
- ⚠️ ClinicalValue con FK a ValueDef eliminati perdono riferimento (CASCADE)

---

## ADR-014: BigInt per ClinicalValue.id

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Tabella ClinicalValue può crescere molto (N pazienti × M visite × K valori × 2 occhi).

**Decisione**:
Usare `BigInt` come tipo PK invece di `Int`.

**Alternative considerate**:
- Int standard
- UUID
- Composite key

**Conseguenze**:
- ✅ Supporta miliardi di record
- ⚠️ Serializzazione JSON richiede attenzione (BigInt → string)

---

## ADR-015: Paginazione Offset-Based

**Data**: (pre-esistente alla documentazione)

**Contesto**:
Liste paginat di pazienti, items, etc.

**Decisione**:
Paginazione offset-based (`page`, `limit`) con extension Prisma.

**Alternative considerate**:
- Cursor-based pagination
- Keyset pagination
- Scroll infinito senza meta

**Conseguenze**:
- ✅ Semplice da implementare
- ✅ Random access a pagine
- ⚠️ Performance degrada su dataset grandi
- ⚠️ Inconsistenza se dati cambiano tra pagine

---

## Template per Nuove Decisioni

```markdown
## ADR-XXX: [Titolo]

**Data**: YYYY-MM-DD

**Contesto**:
[Problema o necessità che ha portato alla decisione]

**Decisione**:
[Cosa è stato deciso]

**Alternative considerate**:
- [Alternativa 1]
- [Alternativa 2]

**Conseguenze**:
- ✅ [Pro]
- ⚠️ [Contro o rischio]
- 🔮 [Considerazioni future]
```

---

> **Nota**: Questo documento è append-only. Le decisioni passate non vanno modificate. 
> Se una decisione viene rivista, aggiungere una nuova entry che referenzia quella precedente.
