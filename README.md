<div align="center">

<img src="/project-logos/sonikoma.png" alt="Sonikoma Logo" width="220" />

# 🎬 Sonikoma — Webtoon to Video AI Platform

**Transform webtoon & manhwa comics into animated MP4 videos with AI-powered panel extraction, speech bubble erasing, TTS voiceover synthesis, and cinematic camera pan/zoom animations.**

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Gemini](https://img.shields.io/badge/AI-Gemini%202.5-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com)

</div>

---

## 🎨 Theme Support & Brand Identity

Sonikoma features dynamic dual-mode theme support (Dark / Light) built with Tailwind CSS & custom CSS design tokens:

|                            Dark Mode (Default)                            |                                 Light Mode                                  |
| :-----------------------------------------------------------------------: | :-------------------------------------------------------------------------: |
| <img src="./client/public/logo-dark.png" width="240" alt="Sonikoma Dark Logo" /> | <img src="./client/public/logo-light.png" width="240" alt="Sonikoma Light Logo" /> |
|                       Modern Sleek Dark (`#09090b`)                       |                      Pristine Clean Light (`#f4f4f5`)                       |

---

## 📸 Application Interface Previews

### 1. Interactive Studio & AI Panel Editor

![Sonikoma AI Storyboard & Video Editor](./client/public/landing-anime-hero.png)

### 2. Creator Dashboard & Project Analytics

![Sonikoma Creator Dashboard & Analytics](./client/public/demo-action-hero.jpg)

---

## ✨ Features & Capabilities

- 🖼️ **Webtoon Panel Scraper** — Automatically fetches, parses, and slices webtoon/manhwa panels from any webtoon series URL.
- 🫧 **AI Speech Bubble Eraser** — Removes speech bubbles seamlessly using Gemini Vision AI + OpenCV inpainting. Includes manual brush refinement, presets, and undo/redo history.
- 🗣️ **TTS Voiceover & Dramatizer** — Synthesizes natural voice narration and multi-character dialogue audio via Microsoft Edge TTS.
- 🎬 **Cinematic Video Compiler** — Renders high-definition MP4 videos with dynamic camera pan/zoom motion effects via MoviePy.
- ✂️ **Advanced Crop & Stitch Editor** — Fully modular editor featuring manual/auto crop, horizontal panel splitting, multi-frame stitching, and style filters.
- 🔀 **Multi-Panel Stitcher** — Vertical and horizontal multi-panel layout canvas with customizable spacing, borders, and alignment.
- 🤖 **Multi-AI Engine Integration** — Powered by Google Gemini 2.5 Flash, Gemini 2.0 Pro, Llama 3 70B, and Mistral 7B.
- 📟 **Real-Time Terminal Streaming** — Live ANSI-colored SSE terminal log stream piped from the Python computational engine directly into the frontend console.
- 🛡️ **Enterprise Security & Reliability** — Rate limiting, CORS policies, JWT authentication, request timeout controls, and zero-downtime health monitoring.

---

## 🏛️ Enterprise Fullstack Architecture

The application follows a scalable **Feature-First Architecture** designed for high maintainability across both client and server:

```
sonikoma/
├── client/                     # React 19 + TypeScript + Vite 6 + Tailwind CSS v4
│   ├── public/                 # Static assets & public media (logos, demo models)
│   └── src/                    # Feature-First Client Architecture
│       ├── app/                # App entry point, global providers & AppRouter
│       ├── features/           # 10 Self-Contained Domain Modules
│       │   ├── admin/          # System audit events, broadcaster & user management
│       │   ├── auth/           # Login, registration, modal dialogs & credentials
│       │   ├── creative/       # Suite dashboard, active project tools & agent preview
│       │   ├── image-editor/   # Crop canvas, auto-crop pipelines, splitters & tools
│       │   ├── intelligence/   # AI models, billing cards & usage diagnostics
│       │   ├── landing/        # Hero showcase, feature highlights & pricing tiers
│       │   ├── platform/       # Creator dashboard, project cards & onboarding guide
│       │   ├── profile/        # User preferences, security settings & activity
│       │   ├── video-editor/   # Video viewport, timeline clips & audio preview
│       │   └── workspace/      # Shell layout, editor sidebar & quick preview
│       ├── shared/             # Reusable UI controls, hooks, types & API client
│       └── styles/             # Global Tailwind tokens & CSS theme variables
├── server/                     # Python 3.11 + FastAPI + Uvicorn + SQLite
│   ├── ai_engine/              # Gemini Vision AI & inpainting pipelines
│   ├── app/                    # FastAPI application factory & middleware
│   ├── common/                 # Logging, exceptions & shared config
│   ├── data/                   # SQLite database (sonikoma.db)
│   ├── database/               # SQLAlchemy models & connection pool
│   ├── features/               # 11 Domain Service Modules
│   │   ├── admin/              # User management & audit logs
│   │   ├── ai/                 # Gemini 2.5 Flash / Pro model orchestration
│   │   ├── audio/              # Edge TTS voiceover synthesis & audio stream
│   │   ├── auth/               # JWT token authentication & user roles
│   │   ├── creative/           # Translation, export & thumbnail pipelines
│   │   ├── image/              # OpenCV panel slicer & bubble inpainting
│   │   ├── landing/            # Public showcase endpoints
│   │   ├── platform/           # Project CRUD & webtoon chapter scraper
│   │   ├── profile/            # User settings & workspace activity
│   │   ├── video/              # MoviePy video compilation & pan/zoom animation
│   │   └── workspace/          # Interactive storyboard narrative & smart crop
│   ├── openapi/                # API specs & OpenAPI router
│   ├── main.py                 # FastAPI Uvicorn entrypoint (Port 8006)
│   └── requirements.txt        # Backend Python dependencies
├── browser-extension/          # Webtoon scraper browser extension
├── e2e/                        # Playwright automated test suites
└── package.json                # Monorepo scripts & dev supervisor
```

---

## 🚀 Quick Start Guide

### Prerequisites

| Component   | Minimum Version  | Download Link                                  |
| :---------- | :--------------- | :--------------------------------------------- |
| **Node.js** | 20.x or higher   | [nodejs.org](https://nodejs.org/)              |
| **Python**  | 3.11.x or higher | [python.org](https://www.python.org/)          |
| **FFmpeg**  | Latest stable    | [ffmpeg.org](https://ffmpeg.org/download.html) |

> 💡 **FFmpeg Installation**:
>
> - **Windows**: `winget install ffmpeg`
> - **macOS**: `brew install ffmpeg`
> - **Linux**: `sudo apt install ffmpeg`

---

### 1️⃣ Clone & Install Node Dependencies

```bash
git clone https://github.com/your-org/sonikoma.git
cd sonikoma
npm install
```

### 2️⃣ Install Python Backend Dependencies

```bash
# Create and activate a virtual environment
python -m venv .venv
.venv\Scripts\activate      # Windows
source .venv/bin/activate    # macOS / Linux

# Install backend dependencies
pip install -r server/requirements.txt
```

### 3️⃣ Configure Environment Variables

```bash
copy .env.example .env        # Windows
cp .env.example .env          # macOS / Linux
```

### 4️⃣ Launch Development Application

```bash
npm run dev
# OR launch individual services with port conflict protection:
npm run dev:client            # Client on Port :5176
npm run dev:server            # FastAPI Backend on Port :8006
```

- **Frontend Application**: [http://localhost:5176](http://localhost:5176)
- **FastAPI Computational Backend**: [http://localhost:8006](http://localhost:8006)
- **Interactive Swagger Docs**: [http://localhost:8006/docs](http://localhost:8006/docs)

---

## 🖥️ Windows Desktop App

Sonikoma can also run as a Windows desktop application. The Electron window loads
the built React interface and starts the Python API on a local-only address; app
data is stored in the current Windows user's application data folder.

The Python backend is included as source, but its AI, image, audio, and video
dependencies are not embedded in the installer. Prepare a Python environment
with `server/requirements.txt` before launching the desktop app. For example:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r server\requirements.txt
npm run desktop:dev
```

To create a Windows installer, run:

```powershell
npm run desktop:win
```

The installer is written to `release/desktop`. If Python is installed in a
custom location, set `SONIKOMA_PYTHON` to the full path of the prepared
`python.exe` before opening Sonikoma. Optional backend keys and settings can be
placed in `%APPDATA%\Sonikoma\.env`.

---

## 🤖 Supported AI Models

| Model Name           | Provider    | Primary Use Case                                    |
| :------------------- | :---------- | :-------------------------------------------------- |
| **Gemini 2.5 Flash** | Google AI   | Default — Fast, multimodal vision & panel detection |
| **Gemini 2.0 Pro**   | Google AI   | High-precision text synthesis & prompt analysis     |
| **Llama 3 70B**      | HuggingFace | Open-source privacy-focused script generation       |
| **Mistral 7B**       | HuggingFace | Lightweight open-source model inference             |

---

## 🛠️ Verification & Build Commands

```bash
# Run TypeScript compilation check across all client files
npm run typecheck

# Build minified production bundle
npm run build

# Run automated tests
npm run test
```

---

<div align="center">

Built with ❤️ using React 19, TypeScript, Python 3.11, FastAPI, OpenCV, MoviePy & Google Gemini AI

</div>
