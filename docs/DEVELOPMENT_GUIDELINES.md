# 📐 DEVELOPMENT GUIDELINES — EyesUp

## Naming Conventions

### File e Directory

| Tipo | Convenzione | Esempio |
|------|-------------|---------|
| **Moduli NestJS** | `kebab-case` | `patients/`, `auth/` |
| **Componenti React** | `PascalCase` | `PatientsList.tsx`, `ItemEdit.tsx` |
| **Hooks** | `camelCase` con prefisso `use` | `usePatients.ts`, `useLogin.ts` |
| **API client** | `kebab-case` con suffisso `.api` | `patients.api.ts` |
| **DTO** | `kebab-case` con suffisso `.dto` | `create-patient.dto.ts` |
| **Test** | stesso nome + `.spec` o `.test` | `auth.service.spec.ts` |
| **Tipi condivisi** | `kebab-case` con suffisso `.types` | `patient.types.ts` |
| **Enum condivisi** | `kebab-case` con suffisso `.enum` | `patient.enum.ts` |

### Codice

| Contesto | Convenzione | Esempio |
|----------|-------------|---------|
| **Classi/Interfacce** | `PascalCase` | `PatientResponseDto`, `AuthService` |
| **Funzioni/Metodi** | `camelCase` | `findOne()`, `getTree()` |
| **Costanti** | `SCREAMING_SNAKE_CASE` | `PAGE_SIZE`, `ROUTES` |
| **Variabili** | `camelCase` | `accessToken`, `templateVersionId` |
| **Enum values** | `SCREAMING_SNAKE_CASE` | `ItemStatus.ACTIVE` |
| **DB columns (Prisma)** | `snake_case` via `@map()` | `fiscal_code`, `template_version_id` |
| **FK fields** | `camelCase` + `Id` suffisso | `buildId`, `patientId` |

### API Endpoints

| Metodo | Pattern | Esempio |
|--------|---------|---------|
| GET list | `GET /{resource}` | `GET /patients` |
| GET single | `GET /{resource}/:id` | `GET /patients/123` |
| GET nested | `GET /{resource}/{action}` | `GET /items/tree` |
| CREATE | `POST /{resource}` | `POST /patients` |
| UPDATE | `PATCH /{resource}/:id` | `PATCH /patients/123` |
| DELETE | `DELETE /{resource}/:id` | `DELETE /patients/123` |
| AUTH | `POST /auth/{action}` | `POST /auth/login` |

---

## Pattern Obbligatori

### Backend (NestJS)

#### 1. Module Structure

```
modules/
└── {feature}/
    ├── {feature}.module.ts      # Module definition
    ├── {feature}.controller.ts  # HTTP endpoints
    ├── {feature}.service.ts     # Business logic
    └── dto/
        ├── create-{feature}.dto.ts
        └── update-{feature}.dto.ts
```

#### 2. Dependency Injection

```typescript
// ✅ Corretto: inject via constructor
@Injectable()
export class PatientsService {
  constructor(private readonly db: PrismaService) {}
}

// ❌ Errato: new diretto
const db = new PrismaService();
```

#### 3. DTO Validation

```typescript
// ✅ Corretto: class-validator decorators
export class CreatePatientDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  name!: string;
}

// ❌ Errato: validazione manuale nel controller
if (!dto.name) throw new BadRequestException();
```

#### 4. Response Mapping

```typescript
// ✅ Corretto: metodo privato di trasformazione
private toPatientPublic(p: Patient): PatientResponseDto {
  return { id: p.id, name: p.name, ... };
}

// ❌ Errato: esporre entity Prisma direttamente
return await this.db.prisma.patient.findUnique(...);
```

#### 5. Error Handling

```typescript
// ✅ Corretto: eccezioni NestJS specifiche
throw new ConflictException('Codice fiscale già in uso');
throw new NotFoundException(`Item id=${id} non trovato`);

// ❌ Errato: throw generico
throw new Error('Something went wrong');
```

### Frontend (React)

#### 1. Component Structure

```
pages/
└── Dashboard/
    └── Patients/
        ├── PatientsList.tsx    # Page component
        ├── PatientCreate.tsx   # Create form page
        └── PatientEdit.tsx     # Edit form page
```

#### 2. Data Fetching con TanStack Query

```typescript
// ✅ Corretto: custom hook + TanStack Query
export function usePatients() {
  return useInfiniteQuery({
    queryKey: ['patients', PAGE_SIZE],
    queryFn: ({ pageParam }) => fetchPatientsApi(pageParam, PAGE_SIZE),
    ...
  });
}

// ❌ Errato: fetch diretto in component
useEffect(() => {
  fetch('/api/patients').then(...)
}, []);
```

#### 3. API Layer Separation

```typescript
// ✅ Corretto: funzione API separata
// api/patients.api.ts
export async function fetchPatientsApi(page: number, limit: number) {
  const res = await http.get('/patients', { params: { page, limit } });
  return res.data;
}

// ❌ Errato: axios diretto nel component
const res = await axios.get('/patients');
```

#### 4. Route Loaders

```typescript
// ✅ Corretto: loader per data fetching pre-render
export async function patientEditLoader({ params }) {
  const patient = await getPatientByIdApi(params.id);
  return { patient };
}

// router.tsx
{ path: '/patients/edit/:id', loader: patientEditLoader, element: <PatientEdit /> }
```

#### 5. Token Management

```typescript
// ✅ Corretto: centralizzato in auth/token.ts
import { getAccessToken, setAccessToken, clearTokens } from '@fe/app/auth/token';

// ❌ Errato: localStorage diretto
localStorage.getItem('token');
```

---

## Come Estendere il Sistema

### Aggiungere un Nuovo Modulo Backend

1. **Creare la struttura**:
   ```bash
   mkdir -p apps/api/src/app/modules/visits
   touch apps/api/src/app/modules/visits/{visits.module,visits.controller,visits.service}.ts
   mkdir apps/api/src/app/modules/visits/dto
   ```

2. **Definire il modulo**:
   ```typescript
   // visits.module.ts
   @Module({
     imports: [],
     controllers: [VisitsController],
     providers: [VisitsService, PrismaService],
   })
   export class VisitsModule {}
   ```

3. **Registrare in AppModule**:
   ```typescript
   // app.module.ts
   imports: [..., VisitsModule]
   ```

4. **Creare DTOs con validazione**

5. **Aggiungere tipi in `libs/contracts`** se condivisi con FE

### Aggiungere una Nuova Pagina Frontend

1. **Creare il componente pagina**:
   ```bash
   mkdir -p apps/web/src/app/pages/Dashboard/Visits
   touch apps/web/src/app/pages/Dashboard/Visits/VisitsList.tsx
   ```

2. **Creare API client**:
   ```bash
   touch apps/web/src/app/api/visits.api.ts
   ```

3. **Creare custom hook**:
   ```bash
   touch apps/web/src/app/hooks/useVisits.ts
   ```

4. **Aggiungere route**:
   ```typescript
   // router.tsx
   { path: ROUTES.VISITS, element: <VisitsList /> }
   ```

5. **Aggiungere route constant**:
   ```typescript
   // routes.ts
   export const ROUTES = {
     ...
     VISITS: '/dashboard/visits',
   };
   ```

### Aggiungere un Campo al Database

1. **Modificare schema.prisma**
2. **Creare migrazione**:
   ```bash
   pnpm prisma:migrate:dev
   ```
3. **Aggiornare DTOs** (create/update)
4. **Aggiornare ResponseDto** in `libs/contracts`
5. **Aggiornare mapping** in service (`toXxxPublic`)

### Aggiungere un Nuovo Item Type

1. **ASSUNZIONE**: Il sistema supporta tipi custom in `ItemDef.type`
2. Aggiungere logica di validazione in `items.service.ts` se necessario
3. Creare componente UI per il nuovo tipo
4. Aggiungere route create/edit dedicate

---

## Anti-Pattern Presenti

> Situazioni nel codice esistente che potrebbero essere migliorate.

### Backend

| Anti-Pattern | Dove | Impatto | Soluzione Suggerita |
|--------------|------|---------|---------------------|
| **Payload `any` in alcuni DTO** | `patients.api.ts:16,21` | Type-safety ridotta | Usare tipi specifici |
| **Config hardcoded** | `auth.module.ts:13-14` | JWT secret in codice | Usare solo env vars |
| **Cascade delete pericoloso** | Schema Prisma | Perdita dati | Considerare soft-delete |
| **No rate limiting** | Auth endpoints | Brute force possibile | Aggiungere @nestjs/throttler |

### Frontend

| Anti-Pattern | Dove | Impatto | Soluzione Suggerita |
|--------------|------|---------|---------------------|
| **Token in localStorage** | `token.ts` | XSS vulnerability | HttpOnly cookies (richiede BE changes) |
| **No error boundaries** | Pagine | Crash UI non gestiti | Aggiungere React Error Boundary |
| **Query invalidation manuale** | - | Cache stale possibile | Systematic invalidation strategy |

---

## Anti-Pattern da Evitare

### ❌ NON Fare

```typescript
// 1. NON usare new per services
const prisma = new PrismaService(); // ❌

// 2. NON esporre entity Prisma direttamente
return this.db.prisma.patient.findMany(); // ❌

// 3. NON validare manualmente nei controller
if (!body.email) throw new BadRequestException(); // ❌

// 4. NON usare localStorage direttamente
localStorage.setItem('token', token); // ❌

// 5. NON fetch in useEffect
useEffect(() => { fetch(...) }, []); // ❌

// 6. NON hardcodare URL
const API_URL = 'http://localhost:3000'; // ❌

// 7. NON ignorare errori silenziosamente
try { ... } catch {} // ❌ (eccetto casi idempotenti documentati)

// 8. NON modificare templateVersionId/type in update
data: { templateVersionId: newId } // ❌ in update
```

### ✅ Fare Invece

```typescript
// 1. Usare dependency injection
constructor(private readonly db: PrismaService) {}

// 2. Mappare a DTO
return this.toPatientPublic(patient);

// 3. Usare class-validator
@IsEmail() email: string;

// 4. Usare modulo token centralizzato
import { setAccessToken } from '@fe/app/auth/token';

// 5. Usare TanStack Query
const { data } = useQuery({ queryKey: [...], queryFn: ... });

// 6. Usare variabili ambiente
const API_URL = import.meta.env.VITE_API_URL;

// 7. Loggare o rilanciare errori
catch (e) { console.error(e); throw e; }

// 8. Considerare campi immutabili dopo creazione
// type e templateVersionId non modificabili
```

---

## Standard Qualitativi Minimi

### Code Style

- **ESLint**: zero warning/error prima di commit
- **Prettier**: formattazione automatica
- **TypeScript strict**: abilitato in tsconfig

### Testing

| Layer | Tipo | Coverage Target |
|-------|------|-----------------|
| Service | Unit test | Logica critica |
| Controller | Integration | Happy path + error cases |
| E2E | E2E | Flussi principali |

### Commit

```
<tipo>(<scope>): <descrizione>

Tipi: feat, fix, refactor, docs, test, chore
Scope: auth, patients, items, web, api, db

Esempio:
feat(patients): add fiscal code uniqueness check
```

### Pull Request

- [ ] Build passa
- [ ] Lint passa
- [ ] Test passano
- [ ] DTO validati con class-validator
- [ ] ResponseDto definiti in libs/contracts se condivisi
- [ ] Migrazioni incluse se schema modificato

---

## Checklist Nuova Feature

```markdown
## Backend
- [ ] Module creato e registrato in AppModule
- [ ] Controller con decoratori Swagger
- [ ] Service con logica separata
- [ ] DTOs con class-validator
- [ ] ResponseDto in libs/contracts (se condiviso)
- [ ] Test unitari service
- [ ] Guards appropriati (JwtAuthGuard)

## Frontend
- [ ] API client in api/*.api.ts
- [ ] Custom hook in hooks/
- [ ] Page component in pages/
- [ ] Route registrata in router.tsx
- [ ] Route constant in routes.ts
- [ ] Loader se necessario

## Database
- [ ] Schema Prisma aggiornato
- [ ] Migrazione creata e testata
- [ ] Indici appropriati
- [ ] Cascade behavior verificato

## Documentazione
- [ ] FLOWS.md aggiornato se nuovo flusso
- [ ] DOMAIN_RULES.md aggiornato se nuove regole
```
