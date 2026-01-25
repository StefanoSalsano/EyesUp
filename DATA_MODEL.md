# 📊 DATA MODEL — EyesUp

## Overview

Il modello dati di EyesUp è progettato per gestire:
- **Multi-tenancy** a livello di struttura sanitaria (Build)
- **Template clinici versionati** per raccolta dati flessibile
- **Dati oftalmologici** con distinzione occhio destro/sinistro
- **Storico immutabile** delle visite e dei valori clinici

---

## Diagramma Entità-Relazioni

```mermaid
erDiagram
    Build ||--o{ User : "ha"
    Build ||--o{ Patient : "gestisce"
    Build }o--|| TemplateVersion : "usa"
    
    User ||--o{ RefreshToken : "possiede"
    User ||--o{ PasswordReset : "richiede"
    
    Patient ||--o{ Visit : "effettua"
    Patient ||--o{ ClinicalValue : "ha"
    
    Visit }o--|| TemplateVersion : "snapshot"
    Visit ||--o{ ClinicalValue : "contiene"
    
    TemplateVersion ||--o{ ItemDef : "definisce"
    
    ItemDef ||--o{ ItemDef : "padre-figlio"
    ItemDef ||--o{ ValueDef : "ha"
    
    ValueDef }o--o| Dictionary : "usa"
    ValueDef ||--o{ ClinicalValue : "valorizza"
```

---

## Entità Principali

### 🏥 Build (Struttura Sanitaria)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `title` | String? | Nome della struttura |
| `chief` | String? | Responsabile/direttore |
| `structure` | String? | Tipo struttura |
| `address`, `phone`, `email` | String? | Contatti |
| `code` | String? | Codice identificativo |
| `templateVersionId` | Int? FK | Template clinico in uso |

**Significato funzionale**: Rappresenta un ambulatorio/clinica. Ogni Build è un tenant isolato con i propri pazienti e utenti.

---

### 👤 User (Utente)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `buildId` | Int? FK | Struttura di appartenenza |
| `role` | String | Ruolo (default: "UNDEFINED") |
| `email` | String UNIQUE | Email di accesso |
| `passwordHash` | String | Password hashata (argon2) |
| `name`, `surname`, `title` | String? | Dati anagrafici |
| `emailVerifiedAt` | DateTime? | Data verifica email |
| `confirmationCode` | String? | Codice conferma email |

**Significato funzionale**: Operatore del sistema (medico, segreteria, admin). Appartiene a una singola Build.

---

### 🔐 RefreshToken

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | String PK (CUID) | Identificativo univoco |
| `userId` | Int FK | Utente proprietario |
| `tokenHash` | String | Hash del token (non plaintext!) |
| `expiresAt` | DateTime | Scadenza |
| `revokedAt` | DateTime? | Data revoca (logout) |

**Significato funzionale**: Token di refresh per rinnovo sessione. Hashato per sicurezza, revocabile.

---

### 🔑 PasswordReset

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | String PK (CUID) | Identificativo univoco |
| `userId` | Int FK | Utente richiedente |
| `tokenHash` | String | Hash del token reset |
| `expiresAt` | DateTime | Scadenza link |
| `usedAt` | DateTime? | Data utilizzo (one-time) |

**Significato funzionale**: Richiesta reset password. One-time use, tracciato.

---

### 🧑‍⚕️ Patient (Paziente)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `buildId` | Int? FK | Struttura di appartenenza |
| `fiscalCode` | String UNIQUE | Codice fiscale |
| `name`, `surname` | String | Anagrafica |
| `gender`, `ethnicity` | String | Dati demografici |
| `birthDate`, `birthPlace` | DateTime, String | Nascita |
| `formattedAddress`, `city`, `postalCode`, `address`, `district` | String? | Indirizzo |
| `email`, `phoneCountry`, `phoneMain` | String? | Contatti |
| `lock`, `lockTimestamp` | Int, DateTime? | Blocco concorrenza |

**Significato funzionale**: Paziente della struttura. Il `fiscalCode` garantisce unicità nazionale. Il lock previene modifiche concorrenti.

---

### 📅 Visit (Visita)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `patientId` | Int FK | Paziente visitato |
| `templateVersionId` | Int? FK | **Snapshot** del template usato |
| `date` | DateTime | Data e ora visita |
| `status` | String? | Stato (es. "completata", "in corso") |

**Significato funzionale**: Una sessione clinica. Il `templateVersionId` congela la struttura del template al momento della visita - modifiche future al template non alterano visite passate.

---

### 📋 TemplateVersion (Versione Template)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `name` | String UNIQUE | Nome versione (es. "v2.1-oftalmologia") |
| `createdAt` | DateTime | Data creazione |

**Significato funzionale**: Contenitore versionato di definizioni cliniche. Permette di evolvere i template senza invalidare dati storici.

---

### 🌳 ItemDef (Definizione Item)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `templateVersionId` | Int FK | Template di appartenenza |
| `type` | String | Tipo: `father`, `list`, `picker`, `text`, `input` |
| `parentId` | Int? FK (self) | Gerarchia padre-figlio |
| `eyeScope` | Enum | `single` (no distinzione) o `double` (dx/sx) |
| `code` | String? UNIQUE(+version) | Codice identificativo |
| `label` | String | Etichetta UI |
| `seq` | Int | Ordine di visualizzazione |
| `status` | Enum | `ACTIVE` o `ARCHIVED` |
| `description` | String? | Note descrittive |

**Significato funzionale**: Nodo dell'albero clinico. Può essere:
- `father`: contenitore (es. "Esame obiettivo")
- `list`: lista di checkbox
- `picker`: selezione singola da opzioni
- `text`: campo testo libero
- `input`: campo numerico

---

### 📝 ValueDef (Definizione Valore)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `itemDefId` | Int FK | Item di appartenenza |
| `legacyId` | Int? UNIQUE | ID sistema legacy (migrazione) |
| `code` | String? UNIQUE(+item) | Codice identificativo |
| `label` | String | Etichetta UI |
| `seq` | Int | Ordine |
| `type` | String | Tipo valore (boolean, number, text, select) |
| `min`, `max`, `interval` | Float? | Vincoli numerici |
| `dataJson` | Json? | Opzioni custom |
| `metaJson` | Json? | Metadati aggiuntivi |
| `def` | String? | Valore default |
| `dictionaryId` | Int? FK | Dizionario di riferimento |

**Significato funzionale**: Definisce cosa e come si può inserire in un campo clinico. Es: "Acuità visiva" con min=0, max=10, interval=0.1.

---

### 📖 Dictionary (Dizionario)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | Int PK | Identificativo univoco |
| `code` | String UNIQUE | Codice (es. "LOGMAR\|DECIMALE\|SNELLEN") |
| `label` | String? | Nome descrittivo |
| `data` | Json | Contenuto strutturato |

**Significato funzionale**: Tabella di lookup riutilizzabile. Es: scale di misurazione oftalmiche, liste di patologie, codici diagnosi.

---

### 💊 ClinicalValue (Valore Clinico)

| Campo | Tipo | Descrizione |
|-------|------|-------------|
| `id` | BigInt PK | Identificativo univoco (BigInt per volume!) |
| `visitId` | Int FK | Visita di riferimento |
| `patientId` | Int FK | Paziente (denormalizzato per query) |
| `valueDefId` | Int FK | Definizione del valore |
| `eye` | Enum | `none`, `left`, `right` |
| `valBool` | Boolean? | Valore se booleano |
| `valNum` | Float? | Valore se numerico |
| `valText` | String? | Valore se testuale |

**Significato funzionale**: Il dato clinico effettivo registrato durante una visita. Supporta tre tipi di storage in base alla natura del valore.

---

## Relazioni Chiave

```mermaid
flowchart TD
    subgraph Tenant["Multi-Tenancy"]
        B[Build] --> U[User]
        B --> P[Patient]
    end
    
    subgraph Clinical["Dati Clinici"]
        P --> V[Visit]
        V --> CV[ClinicalValue]
        CV --> VD[ValueDef]
    end
    
    subgraph Template["Template System"]
        TV[TemplateVersion] --> ID[ItemDef]
        ID --> VD
        VD -.-> D[Dictionary]
    end
    
    B -.->|usa| TV
    V -.->|snapshot| TV
```

### Relazioni 1:N

| Parent | Child | ON DELETE |
|--------|-------|-----------|
| Build | User | CASCADE |
| Build | Patient | CASCADE |
| User | RefreshToken | CASCADE |
| User | PasswordReset | CASCADE |
| Patient | Visit | CASCADE |
| Patient | ClinicalValue | CASCADE |
| Visit | ClinicalValue | CASCADE |
| TemplateVersion | ItemDef | CASCADE |
| ItemDef | ItemDef (children) | CASCADE |
| ItemDef | ValueDef | CASCADE |
| ValueDef | ClinicalValue | CASCADE |

### Relazioni N:1 (opzionali)

| Child | Parent | ON DELETE |
|-------|--------|-----------|
| Build | TemplateVersion | SET NULL |
| Visit | TemplateVersion | SET NULL |
| ValueDef | Dictionary | SET NULL |

---

## Tabelle Critiche

### 🔴 ClinicalValue — ALTA CRITICITÀ

> **Perché**: Contiene i dati clinici effettivi dei pazienti. È la tabella che cresce più rapidamente.

| Aspetto | Dettaglio |
|---------|-----------|
| **Volume** | O(pazienti × visite × valori × 2 occhi) |
| **PK** | `BigInt` per supportare volumi elevati |
| **Indici** | 5 indici per query frequenti |
| **Integrità** | FK verso Visit, Patient, ValueDef con CASCADE |

⚠️ **Attenzione**: Query non indicizzate possono degradare rapidamente le performance.

---

### 🔴 ItemDef + ValueDef — ALTA CRITICITÀ

> **Perché**: Definiscono la struttura dei template clinici. Modifiche impattano la raccolta dati.

| Rischio | Impatto |
|---------|---------|
| Eliminazione ItemDef | CASCADE elimina tutti i ValueDef e ClinicalValue associati |
| Modifica `eyeScope` | Inconsistenza con ClinicalValue già salvati |
| Cambio `type` | UI potrebbe non renderizzare correttamente |

---

### 🟡 TemplateVersion — MEDIA CRITICITÀ

> **Perché**: Collega Build e Visit ai template. Il versionamento garantisce immutabilità storica.

| Regola | Motivazione |
|--------|-------------|
| Mai eliminare versioni in uso | Visite perderebbero riferimento al template |
| Mai modificare ItemDef di versione usata | Alterazione storico clinico |

---

### 🟡 Patient — MEDIA CRITICITÀ

> **Perché**: `fiscalCode` unique è vincolo nazionale. Il lock gestisce concorrenza.

| Campo | Regola |
|-------|--------|
| `fiscalCode` | Mai duplicare, validare formato |
| `lock` + `lockTimestamp` | Implementare logic di lock/unlock |

---

## Cosa NON Modificare Senza Rifattorizzazione

### ⛔ Schema Changes Pericolosi

| Modifica | Perché è pericolosa | Cosa fare invece |
|----------|---------------------|------------------|
| **Cambiare PK da `Int` a altro tipo** | Tutte le FK si rompono | Migrazione complessa con ricreazione tabelle |
| **Rimuovere `eye` da ClinicalValue** | Perdita semantica dx/sx | Mai - è core del dominio oftalmico |
| **Cambiare enum `EyeSide` o `EyeScope`** | Valori esistenti in DB diventano invalidi | Aggiungere valori solo in append |
| **Eliminare `templateVersionId` da Visit** | Rottura immutabilità storica | Mai - viola principio guida |
| **Cambiare tipo di `valBool/valNum/valText`** | Conversione dati esistenti | Migrazioni dati con backup |
| **Rimuovere `legacyId` da ValueDef** | Perdita tracciabilità migrazione legacy | Tenere per retrocompatibilità |

### ⛔ Cascade Deletions

```mermaid
flowchart TD
    Build["🗑️ DELETE Build"]
    Build --> Users["❌ Tutti gli User"]
    Build --> Patients["❌ Tutti i Patient"]
    Patients --> Visits["❌ Tutte le Visit"]
    Visits --> CV["❌ Tutti i ClinicalValue"]
    Patients --> CV2["❌ ClinicalValue (via patient)"]
```

> **Attenzione**: Eliminare una Build cancella A CASCATA tutti i dati clinici dei pazienti!

---

### ⛔ Indici da NON Rimuovere

| Tabella | Indice | Query che dipendono |
|---------|--------|---------------------|
| `clinical_values` | `(visitId)` | Caricamento valori visita |
| `clinical_values` | `(patientId, visitId)` | Storico paziente |
| `clinical_values` | `(valueDefId)` | Aggregazioni per campo |
| `item_defs` | `(templateVersionId, parentId, seq)` | Costruzione albero |
| `patients` | `(buildId)` | Lista pazienti struttura |

---

## Schema Fisico (PostgreSQL)

```sql
-- Tabelle principali
builds              -- Strutture sanitarie (tenant)
users               -- Operatori
refresh_tokens      -- Token sessione
password_resets     -- Reset password

patients            -- Pazienti
visits              -- Visite cliniche

template_versions   -- Versioni template
item_defs           -- Definizioni item (albero)
value_defs          -- Definizioni valori
dictionaries        -- Lookup tables

clinical_values     -- Valori clinici effettivi
```

### Naming Convention

| Prisma Model | PostgreSQL Table |
|--------------|------------------|
| `Build` | `builds` |
| `User` | `users` |
| `RefreshToken` | `refresh_tokens` |
| `PasswordReset` | `password_resets` |
| `Patient` | `patients` |
| `Visit` | `visits` |
| `TemplateVersion` | `template_versions` |
| `ItemDef` | `item_defs` |
| `ValueDef` | `value_defs` |
| `Dictionary` | `dictionaries` |
| `ClinicalValue` | `clinical_values` |

---

## Riferimenti

- Schema Prisma: [`prisma/schema.prisma`](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/prisma/schema.prisma)
- Migrazioni: [`prisma/migrations/`](file:///Users/Pad/development/projects/eyesup-refactoring/eyesup/prisma/migrations)
