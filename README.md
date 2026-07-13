# Industrial Brain: Unified Asset and Operations AI Brain

Industrial Brain is an AI-powered Knowledge Intelligence platform designed for asset-heavy industries. It ingests heterogeneous documents (scanned manuals, P&IDs, work orders, SOPs, and regulations) and makes their collective intelligence queryable, actionable, and visually linked through an interactive Knowledge Graph.

---

## What This Project Does
- Auto-ingests documents from `KB/` and indexes them for cross-document search.
- Builds a local RAG-style retrieval engine for manuals, SOPs, and regulatory references.
- Exposes a FastAPI backend with a Diagnostic Terminal, RCA workflows, and work order logging.
- Serves a React + Vite frontend dashboard with knowledge search, AI task flow, and graph exploration.
- Supports Docker-backed Postgres, Qdrant, and Neo4j for the full service stack.

---

## Project Folder Structure

```text
c:/problem8/
+-- KB/                       # Knowledge Base Directories
¦   +-- Regulations/
¦   +-- SOPs/
¦   +-- OEM Manuals/
¦   +-- Maintenance History/
¦   +-- Inspection Reports/
¦   +-- Incident Reports/
¦   +-- Work Orders/
¦   +-- Equipment Data/
¦   +-- Engineering Drawings/
¦   +-- Expert Knowledge/
+-- backend/                  # FastAPI backend application
¦   +-- config.py             # Environment configuration
¦   +-- database.py           # Database engine and SQL models
¦   +-- rag_engine.py         # Document ingestion and similarity search
¦   +-- kg_engine.py          # Knowledge graph engine
¦   +-- main.py               # FastAPI entry point and routes
¦   +-- seed_data.py          # Seed script for demo data
¦   +-- requirements.txt      # Python dependencies
+-- frontend/                 # React UI (Vite + TypeScript)
¦   +-- src/
¦   +-- package.json
¦   +-- vite.config.ts
¦   +-- tailwind.config.js
+-- docker-compose.yml        # Docker service definitions
+-- agent.md                  # Agent prompt definitions
+-- skillset.md               # Agent capability notes
```

---

## Setup and Run Instructions

### 1. Start Docker Backing Services
If you want the full backend stack, run this from the repository root:
```bash
docker compose up -d
```
If your environment requires the legacy command:
```bash
docker-compose up -d
```

This starts:
- `postgres` for SQL storage
- `qdrant` for vector search
- `neo4j` for knowledge graph storage

> Docker is optional for development. The backend can still run without Docker in local fallback mode using SQLite and JSON-based vector storage.

### 2. Start the Backend
From the `backend/` folder:
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python seed_data.py
uvicorn main:app --reload
```
The backend will be available at `http://localhost:8000`.

### 3. Start the Frontend
From the `frontend/` folder:
```bash
cd frontend
npm install
npm run dev
```
Open the UI at `http://localhost:5173`.

### 4. Verify Full Functionality
1. Start Docker services if you want the full stack.
2. Run the backend and verify `http://localhost:8000/health` returns healthy.
3. Run the frontend and open `http://localhost:5173`.
4. Use the Diagnostic Terminal, ingest KB documents, and run RCA flows.
5. If needed, view API docs at `http://localhost:8000/docs`.

---

## What to Do with Docker
- **Use Docker** when you want the complete stack with Postgres, Qdrant, and Neo4j.
- **Skip Docker** if you are developing locally and only need the backend/frontend demo path.
- **Stop Docker services** with:
```bash
docker compose down
```

---

## Local Fallback vs Docker
| Mode | What Works | Notes |
|---|---|---|
| Docker-backed | Full stack with Postgres, Qdrant, Neo4j | Best for complete platform behavior |
| Local-only | Backend, frontend, chat, RCA, search | Uses SQLite/JSON fallback; good for iteration |

---

## Troubleshooting
- If the frontend cannot reach the backend, ensure the backend is running on `http://localhost:8000`.
- If the backend fails, confirm your Python virtual environment is active and `backend/requirements.txt` is installed.
- If search or graph behavior looks limited, either start Docker backing services or wait for document indexing to finish.

---

## Resume-ready Project Summary
* Built an Industrial Brain platform using React, Vite, FastAPI, Postgres, Qdrant, and Neo4j.
* Created a document ingestion pipeline for manuals, SOPs, and maintenance records.
* Added a knowledge graph and diagnostic AI terminal with an RCA workflow.
* Supported Docker-backed services while preserving a local fallback execution path.
