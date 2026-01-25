# 📋 CONTEXT — EyesUp

## Scopo del Progetto

**EyesUp** è una piattaforma digitale per la gestione clinica oftalmologica. Consente a strutture sanitarie (ambulatori, cliniche oculistiche) di gestire pazienti, visite e raccolta dati clinici oculari in modo strutturato e configurabile.

---

## Dominio Applicativo

**Healthcare / Oftalmologia**

Il sistema opera nel settore delle cure oculistiche, supportando:
- Anamnesi e cartelle cliniche oftalmologiche
- Tracciamento di parametri oculari (occhio destro/sinistro)
- Template clinici versionati e personalizzabili per struttura
- Dizionari clinici (es. scale LOGMAR, Snellen, decimale)

---

## Problemi che Risolve

| Problema | Soluzione EyesUp |
|----------|------------------|
| **Cartelle cliniche cartacee o dispersive** | Centralizza tutti i dati paziente in un'unica piattaforma digitale |
| **Raccolta dati destrutturata** | Template clinici gerarchici e tipizzati (picker, list, input, text) con definizioni valore |
| **Mancanza di storico visite** | Ogni visita è associata a paziente + versione template usata |
| **Difficoltà nella configurazione per struttura** | Le Build (strutture) possono avere template personalizzati |
| **Gestione occhi dx/sx** | Modello nativo `EyeSide` (none/left/right) e `EyeScope` (single/double) |

---

## Utenti Finali

| Ruolo | Descrizione |
|-------|-------------|
| **Medici oculisti** | Registrano visite e valori clinici |
| **Staff di segreteria** | Gestiscono anagrafica pazienti e appuntamenti |
| **Amministratori struttura** | Configurano template clinici e gestiscono utenti |
| **Super Admin** | Gestione multi-struttura e versioning template |

---

## Stack Tecnologico

- **Monorepo**: Nx workspace
- **Backend**: NestJS + Prisma + PostgreSQL
- **Frontend**: React + Vite + TailwindCSS
- **Shared**: Librerie `@eyesup/contracts` e `@eyesup/db`

---

## Principi Guida (Regole Non Negoziabili)

### 🔒 1. Integrità dei Dati Clinici
> I dati clinici (`ClinicalValue`) sono immutabili dopo la conferma della visita. Nessun dato clinico può essere cancellato fisicamente — solo soft-delete dove previsto.

### 👁️ 2. Separazione Occhio Destro/Sinistro
> Ogni valore clinico deve dichiarare esplicitamente a quale occhio appartiene (`EyeSide`). Il sistema supporta sia misurazioni singole (`single`) che bilaterali (`double`).

### 📋 3. Template Versionati
> I template clinici (`TemplateVersion`) sono versionati. Una visita registra sempre la versione del template usata. Modifiche ai template non alterano visite passate.

### 🏥 4. Multi-Struttura (Build)
> Il sistema è progettato per gestire più strutture (`Build`) indipendenti. Ogni struttura ha i propri pazienti, utenti e configurazione template.

### 🔐 5. Autenticazione JWT + Refresh Token
> Accesso protetto con JWT. I refresh token sono hashati, revocabili e con scadenza tracciata.

### 📊 6. Definizioni Flessibili dei Valori
> I `ValueDef` supportano tipologie diverse (numerico con min/max/interval, picker da dizionario, testo libero, booleano) per adattarsi a qualsiasi esigenza clinica.

---

## Struttura Principale

```
eyesup/
├── apps/
│   ├── api/          # Backend NestJS
│   └── web/          # Frontend React
├── libs/
│   ├── contracts/    # Tipi e DTO condivisi
│   └── db/           # Prisma client e utilities
├── prisma/           # Schema e migrazioni
└── docker/           # Configurazione container
```
