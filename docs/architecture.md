# Khaata — Full System Architecture & Tech Stack

**Project Title:** Khaata — An Offline-First, Multilingual, Voice-Driven Agentic AI Ecosystem for Intelligent Small Business Bookkeeping  
**Core Positioning:** *"Never forget who owes you money."* — Voice → Ledger → Audio Proof → Disambiguation → Vendor Confirmation → Udhaar Reminder  
**Languages:** Gujarati, Hindi, English (including code-mixed speech)

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Clients["Client Layer (Offline-First)"]
        M["React Native Mobile App (Expo + TypeScript)<br/>SQLite + Local Audio Files + Sync Queue"]
        W["Next.js Web Dashboard (PWA + TypeScript)<br/>IndexedDB + Service Worker"]
    end

    subgraph Edge["Transport & Security"]
        API["FastAPI Backend (/api/v1/)<br/>HTTPS · JWT (Access/Refresh) · Argon2id · Idempotency Keys"]
    end

    subgraph Core["Backend Domain Services"]
        AUTH["Auth & Tenant Isolation<br/>(business_id scoped)"]
        SYNC["Sync Manager<br/>(/sync/push, /sync/pull)"]
        CUST["Customer & Alias Service"]
        LEDGER["Authoritative Ledger Service<br/>(Atomic, Append-Only)"]
        REM["WhatsApp Reminder Service<br/>(wa.me deep links)"]
    end

    subgraph AI["AI & Agentic Pipeline (ai-engine / backend/agents)"]
        ASR["Stage A: ASR Engine<br/>Faster-Whisper / Indic ASR"]
        EXT["Stage B: Structured Extraction<br/>Quantized / Cloud LLM + Pydantic"]
        CATE["Stage C: CATE Decision Layer<br/>Field Confidence + Hard Safety Rules"]
        LG["LangGraph Contextual Workflow<br/>Memory Retrieval · Disambiguation · Clarification"]
    end

    subgraph Data["Data & Storage Layer"]
        PG[("PostgreSQL<br/>Authoritative Ledger & Users")]
        VEC[("pgvector<br/>Semantic Customer Memory")]
        REDIS[("Redis + Worker<br/>Async Audio/AI Jobs")]
        S3[("S3-Compatible Object Storage<br/>Private Audio Evidence")]
    end

    M -->|HTTPS / REST| API
    W -->|HTTPS / REST| API
    API --> AUTH
    API --> SYNC
    API --> CUST
    API --> LEDGER
    API --> REM

    SYNC --> REDIS
    REDIS --> S3
    REDIS --> ASR
    ASR --> EXT
    EXT --> CATE
    CATE -->|"High Conf (C >= 0.90) + Valid"| CONFIRM["Vendor Confirmation (Human-in-the-Loop)"]
    CATE -->|"Medium/Low or Ambiguous"| LG
    LG --> VEC
    LG --> CUST
    LG --> CONFIRM
    CONFIRM -->|"Approved"| LEDGER

    LEDGER --> PG
    CUST --> PG
    VEC --- PG
```

---

## 2. Complete Technology Stack

| Layer | Technologies | Purpose | Status |
|---|---|---|---|
| **Mobile App** | React Native, **Expo SDK 58**, Expo Router, TypeScript, `expo-sqlite`, `expo-audio`, `expo-file-system`, `lucide-react-native` | Primary vendor app, offline voice capture, local ledger & sync queue, WhatsApp reminders | **Implemented (Frontend)** |
| **Web Dashboard** | **Next.js**, React, TypeScript, PWA (Service Worker), **IndexedDB** | Desktop/browser bookkeeping, analytics, customer management, AI review queue | Planned |
| **Backend API** | **Python**, **FastAPI**, Pydantic v2, SQLAlchemy, Alembic | REST APIs (`/api/v1/`), auth, validation, sync engine, ledger orchestration | Planned |
| **Speech Recognition (ASR)** | **Faster-Whisper** (`small`/`medium`), Indic baseline (**AI4Bharat IndicWhisper / IndicConformer** or cloud Indic ASR) | Gujarati, Hindi, English, and code-mixed transcription | Research Candidates |
| **LLM Extraction** | Quantized **Qwen / Gemma / Llama** candidates vs cloud LLM baseline (behind swappable service interface) | Convert transcript → structured JSON (`customer_mention`, `amount`, `type`, `item`, `payment_mode`) | Research Candidates |
| **Agentic Orchestration** | **LangGraph** (with tenant-isolated checkpoint persistence) | Multi-step contextual reasoning, customer memory lookup, clarification & resume | Planned |
| **Confidence Layer** | **CATE** (Rule-based weighted, Logistic Regression, Gradient Boosting, calibrated probabilities) | Estimate field reliability, prevent silent financial errors, route fast vs contextual path | Core Research Contribution |
| **Primary Database** | **PostgreSQL** (`NUMERIC` money types, UUID PKs, append-only `ledger_entries`) | Authoritative multi-tenant financial & business records | Planned |
| **Vector Memory** | **pgvector** (inside PostgreSQL) | Semantic retrieval of historical customer interaction context | Planned |
| **Async Jobs & Cache** | **Redis** + background worker | Asynchronous audio upload, ASR, and LLM processing | Optional / Scale |
| **Object Storage** | **S3-compatible** private bucket (e.g., Cloudflare R2 / MinIO / S3) | Retain original voice recordings linked as audit proof | Planned |
| **Messaging** | **WhatsApp `wa.me` deep links** (MVP); WhatsApp Business Cloud API (future) | Vendor-approved localized *udhaar* reminders | Implemented on Mobile |
| **DevOps & Infra** | **Docker**, **Docker Compose**, Git/GitHub, Vercel (Web), Cloud container host + GPU inference | Reproducible dev, evaluation, and deployment environments | Planned |
| **Research & Eval** | Python, `pandas`, `scikit-learn`, custom eval scripts (`ai-engine/evaluation/`, `research/`) | WER/CER, exact amount accuracy, customer resolution, ECE, Brier Score, latency & cost | Planned |

---

## 3. End-to-End Voice Transaction Lifecycle

```mermaid
sequenceDiagram
    actor Vendor
    participant Mobile as Mobile App (SQLite)
    participant API as FastAPI + Sync
    participant AI as ASR + LLM + CATE
    participant Graph as LangGraph + pgvector
    participant DB as PostgreSQL Ledger

    Vendor->>Mobile: Speaks "Rameshbhai na ₹500 grocery udhaar"
    Mobile->>Mobile: Save audio + UUID event in SQLite (saved_local)
    Note over Mobile: Works 100% offline — never shown as committed yet
    Mobile->>API: POST /api/v1/voice/upload (Idempotency-Key)
    API-->>Mobile: 202 Accepted (status: processing)
    API->>AI: Transcribe (ASR) → Extract JSON → Run CATE
    alt High Confidence (C >= 0.90) & All Rules Pass
        AI-->>Mobile: awaiting_confirmation
    else Ambiguous (e.g. 2 "Ramesh" matches) or C < 0.90
        AI->>Graph: Activate Contextual Path
        Graph->>DB: Lookup customers, aliases & customer_memories
        Graph-->>Mobile: needs_clarification (one-tap picker / question)
        Vendor->>Mobile: Selects "Rameshbhai Patel"
        Mobile->>API: POST /api/v1/ai/clarify
    end
    Vendor->>Mobile: Reviews transcript & taps "Confirm Transaction"
    Mobile->>API: POST /api/v1/ai/confirm
    API->>DB: Atomic DB txn: insert transaction + ledger_entries + audit_log
    DB-->>API: Authoritative balance & sync cursor
    API-->>Mobile: status: committed (updates Mobile & Web)
```

---

## 4. CATE & LangGraph Routing Policy

1. **Fast Path:** `Audio → ASR → Single-shot LLM Extraction → CATE → Deterministic Validation → Vendor Confirmation → Ledger Commit`
2. **Contextual Path (LangGraph):** Triggered when `C < 0.90`, multiple customer candidates match, or prior context is referenced (*"kal je saman aapyu hatu e j"*).
3. **Illustrative Starting Formula:**
   `C = 0.15·C_a + 0.20·C_n + 0.30·C_m + 0.15·C_t + 0.20·C_c`
   *(ASR quality, customer resolution, amount extraction, transaction type, context consistency — thresholds calibrated empirically on held-out annotated data.)*
4. **Hard Safety Rules (override any score):**
   - Unresolved customer, missing/conflicting amount, duplicate UUID, unsupported transaction type, or missing vendor approval **always** blocks commit.
   - AI agent tools are strictly **read/draft-only**; only the deterministic Ledger Service can write financial records.

---

## 5. Offline-First Sync & Financial Integrity

- **Sync Status State Machine:**
  `saved_local` → `queued` → `uploading` → `uploaded` → `processing` → `needs_clarification` / `awaiting_confirmation` → `committed` (or `failed` / `cancelled`)
- **Conflict Policy:** **No last-write-wins** for money.
  - Committed entries are **immutable** in an **append-only ledger** (`ledger_entries` with `NUMERIC` decimals, never floats).
  - Corrections create explicit **reversal + adjustment** entries with actor, reason, and timestamp.
  - Client-generated UUIDs + `Idempotency-Key` headers prevent duplicate entries on retries (exponential backoff + jitter).
  - Server cursor (`/sync/pull`) keeps Mobile and Web consistent.

---

## 6. Database Schema Summary

Authoritative tables in PostgreSQL (see `docs/database-design.md` for full columns & constraints):
- **Identity & Tenancy:** `users`, `businesses`, `business_members`
- **Core Bookkeeping:** `customers`, `customer_aliases`, `transactions`, `ledger_entries`
- **Voice & AI Pipeline:** `audio_records`, `transcriptions`, `extractions`, `agent_sessions`, `clarifications`
- **Sync, Comms & Trust:** `sync_events`, `reminders`, `audit_logs`, `customer_memories` (`pgvector`)

*(Mobile mirrors a lightweight subset locally in SQLite: `local_customers`, `local_transactions`, `audio_recordings`, `sync_queue`, `app_settings`.)*

---

## 7. Security & Privacy Architecture

- **Auth:** Short-lived JWT access tokens + rotated refresh tokens; **Argon2id** password hashing.
- **Tenant Isolation:** Every query scoped strictly by authenticated `business_id` (never derived from LLM output).
- **Transport & Storage:** HTTPS everywhere; private S3-compatible buckets for audio proof.
- **AI Safety:** Pydantic schema validation + deterministic business rules; zero arbitrary SQL execution by LLM.
- **Privacy:** Consent-based dataset collection, anonymization of customer names/phones/audio, configurable retention/deletion.

---

## 8. Deployment Architecture

```text
  [Android / iOS App (Expo)]      [Next.js Web PWA (Vercel)]
               \                        /
                \------- HTTPS --------/
                            |
                 [FastAPI Docker Container]
                  /         |          \
          [Redis + Worker]  |    [PostgreSQL + pgvector]
                 |          |
        [ASR / LLM Server]  +--> [Private S3 / R2 Audio Storage]
```

AI inference is isolated from the core REST container so heavy ASR/LLM benchmarks never stall ledger read/write responsiveness.

---

## 9. Repository Layout (`KHAATA/`)

```text
KHAATA/
├── mobile/          # Expo Go + React Native + TypeScript (offline SQLite + audio) [Built]
├── web/             # Next.js PWA + TypeScript + IndexedDB dashboard
├── backend/         # FastAPI + SQLAlchemy + Alembic + LangGraph agents
├── ai-engine/       # ASR, extraction, CATE, memory, and evaluation scripts
├── research/        # Anonymized dataset, annotations, experiments, results, paper
├── infrastructure/  # Dockerfiles and deployment configs
├── docs/            # architecture.md, api-specification.md, database-design.md
└── docker-compose.yml
```
