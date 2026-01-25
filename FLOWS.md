# 🔄 FLOWS — EyesUp

## Flussi Principali

---

## 1. Autenticazione

### 1.1 Login

```mermaid
sequenceDiagram
    participant C as Client
    participant API as AuthController
    participant SVC as AuthService
    participant DB as PostgreSQL

    C->>API: POST /auth/login {email, password}
    API->>SVC: login(email, password)
    SVC->>DB: findUnique({email})
    
    alt Utente non trovato
        SVC-->>API: UnauthorizedException
        API-->>C: 401 "Credenziali non valide"
    end
    
    SVC->>SVC: verifyAndMaybeRehash(hash, password)
    
    alt Password bcrypt legacy
        SVC->>SVC: bcrypt.compare() + argon2.hash()
        SVC->>DB: update passwordHash
    else Password argon2
        SVC->>SVC: argon2.verify()
    end
    
    alt Password errata
        SVC-->>API: UnauthorizedException
        API-->>C: 401 "Credenziali non valide"
    end
    
    SVC->>SVC: issueTokens(user)
    SVC->>DB: create RefreshToken (hash)
    SVC-->>API: {accessToken, refreshToken}
    API-->>C: 200 {accessToken, refreshToken}
```

**Validazioni**:
- Email: deve esistere in DB
- Password: deve matchare hash (bcrypt o argon2)

**Errori**:
| Codice | Messaggio | Causa |
|--------|-----------|-------|
| 401 | "Credenziali non valide" | Email inesistente o password errata |

---

### 1.2 Refresh Token

```mermaid
sequenceDiagram
    participant C as Client
    participant API as AuthController
    participant SVC as AuthService
    participant DB as PostgreSQL

    C->>API: POST /auth/refresh {refreshToken}
    API->>SVC: refresh(refreshToken)
    
    SVC->>SVC: jwt.verifyAsync(token, refreshSecret)
    
    alt Token JWT invalido
        SVC-->>API: UnauthorizedException
        API-->>C: 401 "Refresh non valido"
    end
    
    SVC->>DB: findUnique RefreshToken by jti
    
    alt Token non trovato / revocato / scaduto
        SVC-->>API: ForbiddenException
        API-->>C: 403 "Refresh revocato/scaduto"
    end
    
    SVC->>SVC: verify SHA256(token) == tokenHash
    
    alt Hash mismatch
        SVC-->>API: ForbiddenException
        API-->>C: 403 "Mismatch token"
    end
    
    SVC->>DB: update revokedAt (rotation)
    SVC->>DB: findUnique User
    SVC->>SVC: issueTokens(user)
    SVC->>DB: create new RefreshToken
    SVC-->>API: {accessToken, refreshToken}
    API-->>C: 200 {accessToken, refreshToken}
```

**Validazioni**:
- JWT signature valida
- Token esistente in DB
- Non revocato (`revokedAt = null`)
- Non scaduto (`expiresAt > now`)
- Hash corrisponde

**Errori**:
| Codice | Messaggio | Causa |
|--------|-----------|-------|
| 401 | "Refresh non valido" | JWT signature invalida |
| 403 | "Refresh revocato/scaduto" | Token non trovato, revocato o expired |
| 403 | "Mismatch token" | Hash non corrisponde |

---

### 1.3 Logout

```mermaid
sequenceDiagram
    participant C as Client
    participant API as AuthController
    participant SVC as AuthService
    participant DB as PostgreSQL

    C->>API: POST /auth/logout {refreshToken}
    API->>SVC: logout(refreshToken)
    
    SVC->>SVC: jwt.verifyAsync() [try/catch]
    
    alt Token valido
        SVC->>DB: update revokedAt
    end
    
    Note over SVC: Sempre idempotente
    SVC-->>API: {ok: true}
    API-->>C: 200 {ok: true}
```

**Comportamento**: Sempre 200 OK (idempotente), anche con token invalido.

---

### 1.4 Reset Password

```mermaid
sequenceDiagram
    participant C as Client
    participant API as AuthController
    participant SVC as AuthService
    participant DB as PostgreSQL
    participant MAIL as MailService

    rect rgb(240, 240, 255)
        Note over C,MAIL: Fase 1: Richiesta Reset
        C->>API: POST /auth/request-reset {email}
        API->>SVC: requestReset(email)
        SVC->>DB: findUnique User by email
        
        alt Email non trovata
            SVC-->>API: {ok: true}
            Note right of SVC: Privacy: non rivelare
        end
        
        SVC->>SVC: generate random token (32 bytes hex)
        SVC->>DB: invalidate previous reset tokens
        SVC->>DB: create PasswordReset (hash, expires 60min)
        SVC->>MAIL: sendPasswordReset(resetUrl)
        SVC-->>API: {ok: true, resetUrl?}
        API-->>C: 200 {ok: true}
    end

    rect rgb(255, 240, 240)
        Note over C,DB: Fase 2: Esecuzione Reset
        C->>API: POST /auth/reset {token, newPassword}
        API->>SVC: resetPassword(token, newPassword)
        SVC->>DB: findFirst PasswordReset (hash, not used, not expired)
        
        alt Token non valido
            SVC-->>API: UnauthorizedException
            API-->>C: 401 "Token non valido o scaduto"
        end
        
        SVC->>SVC: argon2.hash(newPassword)
        SVC->>DB: $transaction [
        Note right of SVC: 1. Update user passwordHash
        Note right of SVC: 2. Mark token usedAt
        Note right of SVC: 3. Revoke ALL refresh tokens
        SVC->>DB: ]
        SVC-->>API: {ok: true}
        API-->>C: 200 {ok: true}
    end
```

**Validazioni Richiesta**:
- Email: nessuna (privacy)

**Validazioni Reset**:
- Token esistente con hash corrispondente
- Token non usato (`usedAt = null`)
- Token non scaduto (`expiresAt > now`)

**Errori**:
| Codice | Messaggio | Causa |
|--------|-----------|-------|
| 401 | "Token non valido o scaduto" | Token inesistente, già usato, o expired |

---

## 2. Gestione Pazienti

### 2.1 Creazione Paziente

```mermaid
sequenceDiagram
    participant C as Client
    participant GUARD as JwtAuthGuard
    participant CTRL as PatientsController
    participant SVC as PatientsService
    participant DB as PostgreSQL

    C->>GUARD: POST /patients + Bearer token
    GUARD->>GUARD: Validate JWT
    
    alt Token invalido
        GUARD-->>C: 401 Unauthorized
    end
    
    GUARD->>CTRL: @Body() createPatientDto
    Note over CTRL: class-validator esegue validazioni
    
    alt Validazione DTO fallita
        CTRL-->>C: 400 Bad Request
    end
    
    CTRL->>SVC: create(dto)
    SVC->>SVC: checkDuplicateFiscalCode(fiscalCode)
    SVC->>DB: findFirst by fiscalCode
    
    alt Duplicato trovato
        SVC-->>CTRL: ConflictException
        CTRL-->>C: 409 "Codice fiscale già in uso"
    end
    
    SVC->>DB: patient.create(data)
    
    alt Unique constraint violated (race)
        SVC-->>CTRL: ConflictException
        CTRL-->>C: 409 "Codice fiscale già in uso"
    end
    
    SVC->>SVC: toPatientPublic(patient)
    SVC-->>CTRL: PatientResponseDto
    CTRL-->>C: 201 PatientResponseDto
```

**Validazioni DTO** (`CreatePatientDto`):
| Campo | Regola |
|-------|--------|
| `name` | `@IsString @IsNotEmpty @MinLength(1)` |
| `surname` | `@IsString @IsNotEmpty @MinLength(1)` |
| `fiscalCode` | `@MinLength(16) @MaxLength(16)` + uppercase transform |
| `gender` | `@IsEnum(PatientGender)` |
| `ethnicity` | `@IsString @IsNotEmpty` |
| `birthDate` | `@IsISO8601` |
| `birthPlace` | `@IsString @IsNotEmpty` |
| `email` | `@IsEmail` (opzionale) |

**Errori**:
| Codice | Messaggio | Causa |
|--------|-----------|-------|
| 400 | Validation error | DTO non valido |
| 401 | Unauthorized | Token mancante/invalido |
| 409 | "Codice fiscale già in uso" | fiscalCode duplicato |

---

### 2.2 Lista Pazienti (Paginata)

```mermaid
sequenceDiagram
    participant C as Client
    participant CTRL as PatientsController
    participant SVC as PatientsService
    participant DB as PostgreSQL

    C->>CTRL: GET /patients?page=1&limit=20
    CTRL->>SVC: findAll(limit, page)
    SVC->>DB: patient.paginate().withPages()
    DB-->>SVC: {data, meta}
    SVC->>SVC: map toPatientPublic
    SVC-->>CTRL: Pagination<PatientResponseDto>
    CTRL-->>C: 200 {data: [...], meta: {...}}
```

**Query params**:
| Param | Tipo | Vincolo |
|-------|------|---------|
| `page` | int | >= 1 |
| `limit` | int | 1-100 |

**Response meta**:
```typescript
{
  isFirstPage: boolean,
  isLastPage: boolean,
  currentPage: number,
  previousPage: number | null,
  nextPage: number,
  pageCount?: number,
  totalCount?: number
}
```

---

### 2.3 Modifica Paziente

```mermaid
sequenceDiagram
    participant C as Client
    participant CTRL as PatientsController
    participant SVC as PatientsService
    participant DB as PostgreSQL

    C->>CTRL: PATCH /patients/:id + body
    CTRL->>SVC: update(id, dto)
    SVC->>DB: patient.update({where: {id}, data})
    DB-->>SVC: Updated patient
    SVC-->>CTRL: Patient
    CTRL-->>C: 200 Patient
```

**Note**: Update parziale, solo campi presenti nel body vengono modificati.

---

### 2.4 Eliminazione Paziente

```mermaid
sequenceDiagram
    participant C as Client
    participant CTRL as PatientsController
    participant SVC as PatientsService
    participant DB as PostgreSQL

    C->>CTRL: DELETE /patients/:id
    CTRL->>SVC: remove(id)
    SVC->>DB: patient.delete({where: {id}})
    Note over DB: CASCADE: elimina Visit e ClinicalValue
    DB-->>SVC: Deleted patient
    SVC->>SVC: toPatientPublic
    SVC-->>CTRL: PatientResponseDto
    CTRL-->>C: 200 PatientResponseDto
```

> ⚠️ **ATTENZIONE**: Elimina a cascata TUTTE le visite e i valori clinici del paziente.

---

## 3. Gestione Template (Items)

### 3.1 Creazione Item

```mermaid
sequenceDiagram
    participant C as Client
    participant CTRL as ItemsController
    participant SVC as ItemsService
    participant DB as PostgreSQL

    C->>CTRL: POST /items + body
    CTRL->>SVC: create(dto)
    
    alt type != 'father' AND values vuoto
        SVC-->>CTRL: BadRequestException
        CTRL-->>C: 400 "Item non-father devono avere almeno un value"
    end
    
    alt type == 'father' AND values presenti
        SVC-->>CTRL: BadRequestException
        CTRL-->>C: 400 "Item father non devono avere values"
    end
    
    alt parentId specificato
        SVC->>DB: findUnique parent
        alt Parent non esiste
            SVC-->>CTRL: BadRequestException
            CTRL-->>C: 400 "parentId non esiste"
        end
        alt Parent diverso templateVersionId
            SVC-->>CTRL: BadRequestException
            CTRL-->>C: 400 "parentId non appartiene allo stesso templateVersionId"
        end
    end
    
    SVC->>DB: find last seq for same parent
    SVC->>SVC: calcola seq = last.seq + 1
    SVC->>DB: itemDef.create + valueDef.create
    SVC-->>CTRL: ItemDef with values
    CTRL-->>C: 201 ItemDef
```

**Regole business**:
1. `type = 'father'` → `values` deve essere vuoto
2. `type != 'father'` → `values` deve avere almeno 1 elemento
3. `parentId` deve esistere e appartenere allo stesso `templateVersionId`
4. `seq` auto-calcolato se non specificato

---

### 3.2 Albero Template (getTree)

```mermaid
sequenceDiagram
    participant C as Client
    participant CTRL as ItemsController
    participant SVC as ItemsService
    participant DB as PostgreSQL

    C->>CTRL: GET /items/tree?templateVersionId=1&status=ACTIVE&label=visus
    CTRL->>SVC: getTree(templateVersionId, query)
    
    SVC->>DB: findMany ItemDef (status filter)
    SVC->>DB: findMany ValueDef (itemIds)
    
    SVC->>SVC: group values by itemDefId
    SVC->>SVC: build tree structure (byId map)
    SVC->>SVC: attach children to parents
    SVC->>SVC: handle orphans (promote to root)
    SVC->>SVC: sort recursively by seq
    
    alt label filter presente
        SVC->>SVC: filterNodeRec (mantiene antenati)
    end
    
    SVC-->>CTRL: ItemTreeResponseDto
    CTRL-->>C: 200 {templateVersionId, items: [...]}
```

**Query params**:
| Param | Tipo | Default | Descrizione |
|-------|------|---------|-------------|
| `templateVersionId` | int | required | ID template |
| `status` | enum | ACTIVE | ACTIVE / ARCHIVED |
| `label` | string | - | Filtro case-insensitive su label |

**Comportamento filtro label**:
- Match su item label, children label, o values label
- Mantiene gli antenati dei nodi matchati
- Filtra values non matchanti

---

### 3.3 Modifica Item

```mermaid
sequenceDiagram
    participant C as Client
    participant SVC as ItemsService
    participant DB as PostgreSQL

    C->>SVC: update(id, dto)
    SVC->>DB: findUnique item
    
    alt Item non trovato
        SVC-->>C: 404 "Item non trovato"
    end
    
    alt dto.parentId == id
        SVC-->>C: 400 "parentId non può essere uguale a id"
    end
    
    alt dto.parentId specificato e diverso template
        SVC-->>C: 400 "parentId non appartiene allo stesso templateVersionId"
    end
    
    SVC->>DB: $transaction
    Note over DB: 1. Update itemDef
    Note over DB: 2. Delete all valueDefs
    Note over DB: 3. Create new valueDefs
    SVC->>DB: End transaction
    
    SVC-->>C: 200 ItemDef with values
```

**Campi immutabili** (ignorati in update):
- `templateVersionId`
- `type`

**Comportamento values**:
- Se `dto.values` presente → delete all + create new
- Se `dto.values` assente → values non modificati

---

## 4. Flusso Frontend: Gestione 401

```mermaid
sequenceDiagram
    participant UI as React Component
    participant TQ as TanStack Query
    participant AX as Axios Interceptor
    participant API as Backend

    UI->>TQ: useQuery/useMutation
    TQ->>AX: HTTP request
    AX->>AX: Attach Bearer token
    AX->>API: Request
    API-->>AX: 401 Unauthorized
    
    alt Primo 401
        AX->>AX: isRefreshing = true
        AX->>API: POST /auth/refresh
        
        alt Refresh success
            API-->>AX: {newAccessToken, newRefreshToken}
            AX->>AX: Update localStorage
            AX->>AX: Retry original request
            AX->>API: Original request (new token)
            API-->>AX: Response
            AX-->>TQ: Response
        else Refresh failed
            AX->>AX: clearTokens()
            AX->>AX: redirect to /signin
        end
    else 401 durante refresh in corso
        AX->>AX: enqueue callback
        Note over AX: Attende flush con nuovo token
        AX->>API: Retry con nuovo token
    end
    
    TQ-->>UI: Data / Error
```

**Chiavi localStorage**:
- `eyesUP_access_token`
- `eyesUP_refresh_token`

---

## 5. Flusso Route Protection (Frontend)

```mermaid
flowchart TD
    START[Navigazione] --> CHECK{Route type?}
    
    CHECK -->|Protected| PROT[protectedLoader]
    CHECK -->|Guest| GUEST[guestLoader]
    CHECK -->|Public| RENDER[Render page]
    
    PROT --> HASTOKEN{Token exists?}
    HASTOKEN -->|No| SIGNIN[Redirect /signin]
    HASTOKEN -->|Yes| EXPIRED{isExpired?}
    EXPIRED -->|Yes| SIGNIN
    EXPIRED -->|No| RENDER
    
    GUEST --> HASTOKEN2{Token exists?}
    HASTOKEN2 -->|No| RENDER
    HASTOKEN2 -->|Yes| EXPIRED2{isExpired?}
    EXPIRED2 -->|Yes| RENDER
    EXPIRED2 -->|No| DASHBOARD[Redirect /dashboard]
```

**Protected routes**: `/dashboard/*`, `/patients/*`, `/items/*`
**Guest routes**: `/signin`, `/signup`, `/reset-password`, `/reset`

---

## Riepilogo Errori HTTP

| Codice | Quando |
|--------|--------|
| 200 | Success (GET, PATCH, logout, reset request) |
| 201 | Created (POST) |
| 400 | Validazione DTO fallita, regole business violate |
| 401 | Token mancante, invalido, o scaduto |
| 403 | Refresh token revocato o mismatch |
| 404 | Risorsa non trovata |
| 409 | Conflitto (duplicato unique) |
