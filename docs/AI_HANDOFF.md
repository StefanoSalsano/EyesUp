# 🤖 AI HANDOFF — EyesUp

> Documento per future AI o sviluppatori che intervengono sul progetto.

---

## Introduzione al Progetto

**EyesUp** è una piattaforma per la gestione clinica oftalmologica. Permette a strutture sanitarie di:
- Gestire pazienti con anagrafica completa
- Registrare visite cliniche
- Raccogliere dati clinici oftalmici con distinzione occhio destro/sinistro
- Configurare template clinici personalizzabili e versionati

Il sistema è costruito come monorepo Nx con:
- **Backend**: NestJS + Prisma + PostgreSQL
- **Frontend**: React + Vite + TanStack Query
- **Condiviso**: Librerie per tipi e database

---

## Ordine di Lettura Consigliato

Per comprendere il progetto, leggi i documenti in questo ordine:

| # | File | Cosa Impari |
|---|------|-------------|
| 1 | **CONTEXT.md** | Scopo, dominio, utenti, principi guida |
| 2 | **DATA_MODEL.md** | Entità, relazioni, tabelle critiche |
| 3 | **ARCHITECTURE.md** | Stack, struttura, flussi dati, pattern |
| 4 | **DOMAIN_RULES.md** | Regole business, vincoli, casi limite |
| 5 | **FLOWS.md** | Sequenze operative dettagliate |
| 6 | **DECISIONS.md** | Perché le cose sono fatte così |
| 7 | **DEVELOPMENT_GUIDELINES.md** | Come codificare correttamente |
| 8 | **AI_HANDOFF.md** | Questo documento |

---

## Mappa del Codice

### Entry Points

| Cosa | Dove |
|------|------|
| Backend main | `apps/api/src/main.ts` |
| Frontend main | `apps/web/src/main.tsx` |
| Schema DB | `prisma/schema.prisma` |
| App module BE | `apps/api/src/app/app.module.ts` |
| Router FE | `apps/web/src/app/router/router.tsx` |
| Tipi condivisi | `libs/contracts/src/index.ts` |

### Moduli Business

| Modulo | Path | Responsabilità |
|--------|------|----------------|
| Auth | `apps/api/src/app/modules/auth/` | Login, refresh, logout, reset password |
| Patients | `apps/api/src/app/modules/patients/` | CRUD pazienti |
| Items | `apps/api/src/app/modules/items/` | Template clinici (ItemDef, ValueDef) |
| Mail | `apps/api/src/app/modules/mail/` | Invio email con template |

### Pattern Ricorrenti

```
apps/api/src/app/modules/{feature}/
├── {feature}.module.ts      # Registrazione NestJS
├── {feature}.controller.ts  # HTTP endpoints
├── {feature}.service.ts     # Business logic
└── dto/
    ├── create-{feature}.dto.ts
    └── update-{feature}.dto.ts
```

```
apps/web/src/app/
├── api/{feature}.api.ts     # HTTP calls
├── hooks/use{Feature}.ts    # TanStack Query hooks
└── pages/Dashboard/{Feature}/
    ├── {Feature}List.tsx
    ├── {Feature}Create.tsx
    └── {Feature}Edit.tsx
```

---

## Parti Più Delicate del Sistema

### 🔴 Massima Attenzione

#### 1. ClinicalValue

**Perché è critico**: Contiene i dati clinici effettivi dei pazienti.

```
ClinicalValue
├── visitId     → Visit (CASCADE)
├── patientId   → Patient (CASCADE)
├── valueDefId  → ValueDef (CASCADE)
├── eye         → EyeSide enum
└── valBool/valNum/valText → dato effettivo
```

**Rischi**:
- Eliminare Patient/Visit elimina TUTTI i ClinicalValue
- Modificare ValueDef può rompere riferimenti
- `eye` deve essere coerente con `ItemDef.eyeScope`

#### 2. Template Version System

```
TemplateVersion
├── ItemDef (albero gerarchico)
│   └── ValueDef (definizioni valori)
├── Build.templateVersionId (template attivo)
└── Visit.templateVersionId (snapshot)
```

**Rischi**:
- Modificare ItemDef/ValueDef di template in uso altera storico
- Eliminare TemplateVersion referenziato perde contesto visite

#### 3. Auth Token Flow

```
Login → Access Token (24h) + Refresh Token (30d)
              ↓
         401 Error
              ↓
    POST /auth/refresh → Nuovi token + Revoca vecchio
              ↓
         Retry request
```

**File chiave**: 
- `apps/api/src/app/modules/auth/auth.service.ts`
- `apps/web/src/app/api/http/axios.ts` (interceptor)# 🤖 AI HANDOFF — EyesUp

---

### 🟡 Attenzione Moderata

#### 4. Cascade Deletes

| Eliminando | Si perdono |
|------------|------------|
| Build | Users, Patients, Visits, ClinicalValues |
| Patient | Visits, ClinicalValues |
| Visit | ClinicalValues |
| ItemDef | Children, ValueDefs, ClinicalValues |
| ValueDef | ClinicalValues |

#### 5. Validazione Business Rules

Regole controllate solo da logica applicativa (non DB):
- Item `father` non può avere values
- Item non-father deve avere almeno 1 value
- `parentId` deve appartenere allo stesso `templateVersionId`

**File**: `apps/api/src/app/modules/items/items.service.ts:25-42`

---

## Errori Comuni da Evitare

### ❌ NON Fare

| Errore | Perché è Sbagliato | Cosa Fare Invece |
|--------|-------------------|------------------|
| Modificare `ItemDef.type` in update | Tipo è immutabile per design | Creare nuovo ItemDef |
| Cambiare `templateVersionId` di ItemDef | Rompe integrità template | Creare in altro template |
| Eliminare Build senza conferma | Elimina TUTTI i dati clinici | Aggiungere soft-delete |
| Salvare refresh token in chiaro | Security vulnerability | Hashare sempre con SHA256 |
| Usare `any` nei DTOs | Perde type-safety | Definire tipi specifici |
| Fetch in useEffect | Ignora caching, race conditions | Usare TanStack Query |
| Modificare eyeScope con dati esistenti | Inconsistenza ClinicalValue | Bloccare modifica |

### ⚠️ Attenzione Speciale

```typescript
// ❌ Questo causa perdita dati silenziosa
await prisma.itemDef.delete({ where: { id } });
// → CASCADE elimina ValueDef → CASCADE elimina ClinicalValue

// ✅ Verificare prima
const hasValues = await prisma.clinicalValue.count({ 
  where: { valueDef: { itemDefId: id } } 
});
if (hasValues > 0) throw new ConflictException('Item has clinical data');
```

---

## Come Proporre Modifiche Senza Rompere il Dominio

### Checklist Pre-Modifica

```markdown
## Prima di modificare qualsiasi cosa:

1. [ ] Ho letto CONTEXT.md e conosco lo scopo del progetto
2. [ ] Ho letto DATA_MODEL.md e conosco le relazioni
3. [ ] Ho verificato se la modifica impatta ClinicalValue
4. [ ] Ho verificato i CASCADE delete coinvolti
5. [ ] Ho controllato DOMAIN_RULES.md per regole implicite
6. [ ] Ho verificato se serve migrazione DB
```

### Per Modifiche allo Schema

1. **Mai eliminare colonne con dati**
2. **Mai cambiare tipo di FK**
3. **Aggiungere campi come nullable o con default**
4. **Testare migrazione su copia del DB**

```bash
# Workflow sicuro
pnpm prisma:migrate:dev --name descrizione_migrazione
# Verificare SQL generato in prisma/migrations/
# Testare rollback se necessario
```

### Per Nuove Feature

1. Seguire struttura moduli esistente
2. Creare DTOs con class-validator
3. Aggiungere tipi in `libs/contracts` se condivisi
4. Aggiornare FLOWS.md se nuovo flusso
5. Aggiornare DOMAIN_RULES.md se nuove regole

### Per Bug Fix

1. Identificare la root cause nel service, non nel controller
2. Verificare che il fix non rompa altri flussi
3. Aggiungere test per prevenire regressione

---

## Domande Frequenti

### Q: Posso eliminare un paziente?
**A**: Sì, ma CASCADE elimina tutte le visite e i valori clinici. Valuta soft-delete.

### Q: Posso modificare la struttura di un template?
**A**: Dipende. Se il template è in uso (referenziato da Visit), le modifiche alterano il contesto storico. Meglio creare nuova versione.

### Q: Come aggiungo un nuovo tipo di item?
**A**: Il campo `type` è stringa libera. Aggiungi logica in `items.service.ts` se serve validazione specifica, poi crea UI dedicata.

### Q: Dove trovo i tipi condivisi?
**A**: `libs/contracts/src/` contiene tutti i DTOs e enum condivisi tra FE e BE.

### Q: Come funziona l'autenticazione?
**A**: JWT con access (24h) e refresh (30d) token. Il refresh token è hashato in DB e ruotato ad ogni refresh. Vedi FLOWS.md sezione 1.

### Q: Cosa succede se modifico eyeScope?
**A**: Se l'item ha già ClinicalValue, potresti avere inconsistenze (valori single vs double). Al momento NON c'è check. **ASSUNZIONE**: è un caso da gestire.

---

## Contatti e Risorse

| Risorsa | Dove |
|---------|------|
| Schema DB | `prisma/schema.prisma` |
| Migrazioni | `prisma/migrations/` |
| Env vars | `.env.development`, `.env.production` |
| Swagger | `http://localhost:3000/api` (in dev) |
| Prisma Studio | `pnpm prisma:studio:dev` |

---

## Invarianti da Preservare

> Queste condizioni DEVONO rimanere sempre vere.

1. **Ogni ClinicalValue ha visitId, patientId, valueDefId validi**
2. **Visit.templateVersionId congela la versione usata**
3. **ItemDef.parentId referenzia sempre stesso templateVersionId**
4. **RefreshToken.tokenHash = SHA256(token originale)**
5. **User.passwordHash è sempre Argon2id o bcrypt valido**
6. **Patient.fiscalCode è unique e 16 caratteri uppercase**

Se una modifica viola queste invarianti, **fermarsi e riconsiderare**.

---

## Glossario

| Termine | Significato |
|---------|-------------|
| **Build** | Struttura sanitaria (tenant) |
| **ItemDef** | Definizione di un campo nel template clinico |
| **ValueDef** | Definizione di un valore accettabile per un ItemDef |
| **ClinicalValue** | Valore clinico effettivo registrato in una visita |
| **EyeSide** | Qual occhio: none, left, right |
| **EyeScope** | Se il campo richiede misura singola o per entrambi gli occhi |
| **TemplateVersion** | Contenitore versionato di definizioni cliniche |
| **Refresh Token Rotation** | Ogni refresh revoca il token usato e ne genera uno nuovo |

---

> **Ultimo aggiornamento**: 2026-01-25
> **Autore**: Documentazione generata da analisi codebase
