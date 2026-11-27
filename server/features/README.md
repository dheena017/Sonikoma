# Features (`server/features/`)

## 1. Overview & Architecture
The `server/features/` directory contains Sonikoma's **8 domain-driven application modules**, establishing structural parity with the frontend client (`client/src/features/`).

Each feature domain is a self-contained module encapsulating its own:
- `router.py`: FastAPI route handlers and endpoint documentation.
- `service.py`: Business logic, domain workflows, and async orchestration.
- `schemas.py`: Pydantic request models, response DTOs, and input validation.
- `repository.py` *(where applicable)*: Database persistence queries and data mapping.
- `README.md`: Technical documentation, data flow diagrams, and API contracts.

```text
server/features/
├── ai/                   # 1. AI Engine orchestration, models, chat, narrative, prompts, analysis
├── audio/                # 2. Audio analysis, speech/TTS, subtitles, mixer, sync, settings
├── auth/                 # 3. Authentication, JWT sessions, OAuth, and user credentials
├── creative/             # 4. Creative suite tools, AI agent, optimizer, thumbnails, translation
├── landing/              # 5. Public showcase endpoints, stats, tiers, and demo reels
├── platform/             # 6. Core platform hub (dashboard, projects, scraper, jobs, terminal, health)
├── profile/              # 7. User profile, account preferences, developer API keys, billing
└── workspace/            # 8. Studio editor engine, storyboard, viewer, auto-crop
```

---

## 2. Shared Kernel & Infrastructure Relationships
Feature domains interact with shared kernel infrastructure:
- **`core`**: Global configuration, JWT security, structured logging, cache, and exceptions.
- **`database`**: Database connection pool, session dependency injection (`get_db`), and migrations.
- **`providers`**: Third-party adapters for external APIs (OpenAI, Gemini, Anthropic, ElevenLabs, FFmpeg).

Cross-domain calls are orchestrated through public service functions rather than direct internal state mutations.

---

## 3. Parity Mapping Matrix

| # | Backend Domain | Frontend Counterpart (`client/src/features/`) | Sub-Domains / Modules | What Lives Here |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **`ai/`** | `models/` | `agent`, `analysis`, `catalog`, `chat`, `narrative`, `prompts`, `router`, `series`, `thumbnails`, `training`, `translation`, `utils` | AI models, chat, narrative, prompts, analysis, series studio |
| **2** | **`audio/`** | `workspace/` | `analysis`, `mixer`, `router`, `settings`, `speech`, `subtitles`, `sync`, `utils` | Audio analysis, speech, subtitles, mixer, sync |
| **3** | **`auth/`** | `auth/` | `login`, `register`, `forgot-password`, `oauth`, `session` | Login, Register, Reset Password, OAuth, JWT sessions |
| **4** | **`creative/`** | `creative/` | `agent`, `optimizer`, `thumbnails`, `translation` | Creative suite agent, optimizer, thumbnails, translation |
| **5** | **`landing/`** | `landing/` | `hero`, `demo`, `features`, `pricing`, `faq` | Public landing page, demo reels, pricing tiers, marketing |
| **6** | **`platform/`** | `platform/` | `dashboard`, `health`, `jobs`, `notifications`, `projects`, `scraper`, `shell`, `terminal` | Dashboard, Health, Jobs, Notifications, Projects, Scraper, Shell, Terminal |
| **7** | **`profile/`** | `profile/` | `router`, `services`, `schemas` | User profile, account settings, developer API keys, billing |
| **8** | **`workspace/`** | `workspace/` | `router`, `services`, `skills`, `schemas` | Studio shell, imported-assets, storyboard, viewer, auto-crop |

---

## 4. Architectural Rules
1. **No Circular Dependencies**: Sub-domains inside `platform/` or `workspace/` must not circularly import each other.
2. **Schema Uniformity**: All API contracts must be defined with Pydantic V2 and exported in `schemas.py`.
3. **Decoupled Background Tasks**: Long-running operations (scraping, AI synthesis, video render) must be submitted via `services.jobs.job_manager` to prevent blocking the event loop.
4. **Documentation Compliance**: Every feature and sub-domain directory must contain a comprehensive `README.md` following the standard 7-section specification.
