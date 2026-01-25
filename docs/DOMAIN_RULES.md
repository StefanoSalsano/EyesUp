# 📜 DOMAIN RULES — EyesUp

## Regole di Business Esplicite

### Autenticazione

| Regola | Fonte | Dettaglio |
|--------|-------|-----------|
| **Password hashata con Argon2id** | `auth.service.ts:198` | Nuove password sempre Argon2id |
| **Migrazione automatica da bcrypt** | `auth.service.ts:31-51` | Se hash legacy (bcrypt), dopo verifica si re-hasha con Argon2id |
| **Access token 24h** | `auth.module.ts:14` | JWT access scade dopo 24 ore |
| **Refresh token 30 giorni** | `auth.service.ts:28` | Configurabile via `REFRESH_TTL_DAYS` |
| **Refresh token rotation** | `auth.service.ts:112` | Ogni refresh revoca il token usato e ne emette uno nuovo |
| **Reset password one-time** | `auth.service.ts:205-206` | Token segnato come `usedAt` dopo uso |
| **Reset password = logout globale** | `auth.service.ts:209-212` | Cambio password revoca tutti i refresh token attivi |
| **Privacy su reset** | `auth.service.ts:146` | Se email non esiste, restituisce comunque `{ok: true}` |

### Pazienti

| Regola | Fonte | Dettaglio |
|--------|-------|-----------|
| **Codice fiscale unico** | `schema.prisma:112`, `patients.service.ts:53-57` | Vincolo unique + check preventivo |
| **Codice fiscale 16 caratteri** | `create-patient.dto.ts:36-37` | Validazione esatta lunghezza |
| **Codice fiscale uppercase** | `create-patient.dto.ts:38` | Transform automatico a maiuscolo |
| **Ordinamento default per nome** | `patients.service.ts:27` | Lista pazienti ordinata alfabeticamente |

### Template Clinici (Items)

| Regola | Fonte | Dettaglio |
|--------|-------|-----------|
| **Item non-father → almeno 1 value** | `items.service.ts:25-27` | Validazione: list/picker/text/input devono avere values |
| **Item father → zero values** | `items.service.ts:28-30` | Validazione: father non può avere values |
| **Parent deve appartenere allo stesso template** | `items.service.ts:39-41` | Cross-template parenting vietato |
| **Seq auto-incremento** | `items.service.ts:44-49` | Se non specificato, si calcola dal massimo esistente + 1 |
| **Update non modifica type/templateVersionId** | `items.service.ts:175-176` | Campi immutabili dopo creazione |
| **Update values = replace completo** | `items.service.ts:189-207` | Delete all + create new in transazione |
| **Status default ACTIVE** | `schema.prisma:201` | Nuovi item nascono attivi |
| **Tree filtra per status** | `items.service.ts:230` | Default: solo item ACTIVE |

---

## Regole Implicite (Dedotte dal Codice)

### Multi-Tenancy

| Regola | Evidenza |
|--------|----------|
| **Build è il tenant principale** | FK `buildId` su User e Patient |
| **Cascading delete su Build** | `onDelete: Cascade` in schema |
| **Utente appartiene a una sola Build** | `buildId Int?` singolo, non array |

### Gestione Occhi

| Regola | Evidenza |
|--------|----------|
| **EyeSide enum: none/left/right** | `schema.prisma:10-14` |
| **EyeScope: single o double** | `schema.prisma:21-24` |
| **ClinicalValue ha sempre eye** | `schema.prisma:271`, default `none` |
| **ItemDef dichiara eyeScope** | `schema.prisma:193` - determina quanti ClinicalValue servono |

### Immutabilità Storica

| Regola | Evidenza |
|--------|----------|
| **Visit referenzia templateVersionId** | `schema.prisma:153-154` - snapshot della versione usata |
| **SetNull su delete template** | `onDelete: SetNull` - visita non perde dati, solo riferimento |
| **legacyId su ValueDef** | Campo per tracciabilità migrazione |

### Tokens e Sicurezza

| Regola | Evidenza |
|--------|----------|
| **Refresh token hashato SHA256** | `auth.service.ts:12, 76` |
| **CUID per ID token** | `schema.prisma:78, 92` |
| **Token mai salvato in chiaro** | Solo hash in DB |
| **Idempotenza logout** | `auth.service.ts:127-132` - catch silenzioso |

---

## Vincoli di Dominio

### Vincoli Hard (Enforced dal DB)

```sql
-- Unique constraints
users.email                    UNIQUE
patients.fiscal_code           UNIQUE  
template_versions.name         UNIQUE
item_defs(templateVersionId, code)  UNIQUE
value_defs(itemDefId, code)    UNIQUE
value_defs.legacy_id           UNIQUE

-- Check via validazione DTO
patients.fiscal_code           LENGTH = 16
pagination.limit               1 <= limit <= 100
pagination.page                >= 1
```

### Vincoli Soft (Enforced da Logica Applicativa)

| Vincolo | Dove | Cosa Succede se Violato |
|---------|------|-------------------------|
| Item non-father deve avere values | `items.service.ts:25-27` | BadRequestException |
| Item father non deve avere values | `items.service.ts:28-30` | BadRequestException |
| Parent deve essere stesso template | `items.service.ts:39-41` | BadRequestException |
| parentId ≠ id (no self-reference) | `items.service.ts:157` | BadRequestException |
| Token reset non scaduto | `auth.service.ts:188` | UnauthorizedException |
| Token reset non già usato | `auth.service.ts:187` | UnauthorizedException |

---

## Casi Limite Gestiti

### Autenticazione

| Caso | Comportamento |
|------|---------------|
| **Login con password bcrypt legacy** | Verifica + re-hash automatico in Argon2id |
| **Refresh con token revocato** | 403 Forbidden "Refresh revocato/scaduto" |
| **Refresh con token mismatch** | 403 Forbidden "Mismatch token" |
| **Reset password email inesistente** | 200 OK (privacy) |
| **Reset password token scaduto** | 401 "Token non valido o scaduto" |
| **Logout con token invalido** | 200 OK (idempotente) |
| **401 multipli simultanei** | Queue + single-flight refresh (fe: `axios.ts:51-60`) |

### Pazienti

| Caso | Comportamento |
|------|---------------|
| **Creazione con fiscalCode duplicato** | 409 Conflict "Codice fiscale già in uso" |
| **fiscalCode case mismatch** | Transform automatico uppercase |

### Items

| Caso | Comportamento |
|------|---------------|
| **Creazione senza seq** | Auto-calcolo da ultimo + 1 |
| **Update values vuoto** | Delete all values esistenti |
| **Get tree senza risultati** | Ritorna `{templateVersionId, items: []}` |
| **Filtro label su tree** | Mantiene antenati dei nodi matchati |
| **Nodo orfano (parent non esiste)** | Promosso a root ("dati sporchi" - `items.service.ts:299-300`) |

---

## Casi NON Gestiti (Potenzialmente Pericolosi)

> ⚠️ **ATTENZIONE**: I seguenti scenari non hanno gestione esplicita nel codice attuale.

### 🔴 Alta Priorità

| Scenario | Rischio | Raccomandazione |
|----------|---------|-----------------|
| **Eliminazione Build con dati** | CASCADE elimina TUTTI i pazienti e visite | Aggiungere soft-delete o conferma esplicita |
| **Modifica eyeScope dopo ClinicalValue esistenti** | Inconsistenza: valori salvati con eye diverso | Bloccare modifica se item ha ClinicalValue |
| **Eliminazione ItemDef con ClinicalValue** | CASCADE elimina valori clinici | Considerare archivio invece di delete |
| **Rate limiting su auth endpoints** | Brute force possibile | Implementare rate limit |
| **Validazione password strength** | Password deboli accettate | Aggiungere policy minima |

### 🟡 Media Priorità

| Scenario | Rischio | Raccomandazione |
|----------|---------|-----------------|
| **Concorrenza modifica paziente** | Lock field presente ma non enforce in logica | Implementare optimistic locking |
| **Template version in uso non eliminabile** | Cascade lo permette via DB | Aggiungere check applicativo |
| **Cambio ruolo utente** | Nessun audit trail | Loggare modifiche ruolo |
| **Scadenza access token senza refresh** | UX degradata | Gestire caso frontend |

### 🟢 Bassa Priorità

| Scenario | Rischio | Raccomandazione |
|----------|---------|-----------------|
| **Paginazione oltre limite** | Ritorna pagina vuota | Comportamento accettabile |
| **Filtro tree con label non trovata** | Ritorna albero vuoto | Comportamento atteso |
| **Avatar URL non valido** | Salvato comunque | Validazione URL più stretta |

---

## Matrice Validazione

| Entità | Campo | Validazione |
|--------|-------|-------------|
| Patient | fiscalCode | `@MaxLength(16) @MinLength(16)` + uppercase transform |
| Patient | email | `@IsEmail()` (opzionale) |
| Patient | birthDate | `@IsISO8601()` |
| Patient | gender | `@IsEnum(PatientGender)` |
| Item | templateVersionId | `@IsInt() @Min(1)` |
| Item | type | `@IsString() @MaxLength(50)` |
| Item | label | `@IsString() @MaxLength(255)` |
| ValueDef | type | `@IsString() @MaxLength(50)` |
| ValueDef | min/max/interval | `@Type(() => Number)` (opzionali) |
| Pagination | page | `@IsInt() @Min(1)` |
| Pagination | limit | `@IsInt() @Min(1) @Max(100)` |

---

## Invarianti di Sistema

> Condizioni che devono essere SEMPRE vere.

1. **Ogni ClinicalValue ha un valueDefId valido**
   - FK constraint + CASCADE previene orfani

2. **Ogni Visit ha un patientId valido**
   - FK constraint + CASCADE

3. **RefreshToken.tokenHash corrisponde a SHA256 del token originale**
   - Logica centralizzata in `auth.service.ts`

4. **User.passwordHash è sempre Argon2id o bcrypt valido**
   - Migrazione automatica a Argon2id

5. **Item.parentId referenzia sempre lo stesso templateVersionId**
   - Check applicativo in create/update

6. **Pagination restituisce sempre meta valida**
   - Prisma extension garantisce struttura
