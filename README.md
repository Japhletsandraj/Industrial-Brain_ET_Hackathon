# Industrial Brain
## AI Co-Pilot for Industrial Safety, Reliability, and Knowledge Intelligence

Submission for the AI ET Hackathon by Economics Times.

Industrial Brain is an AI-powered operations intelligence platform for asset-heavy industries. It transforms siloed engineering documents, maintenance logs, SOPs, OEM manuals, and regulatory references into a searchable, explainable, and actionable knowledge system that helps plant teams respond faster, work safer, and make better decisions.

---

## The Problem

Industrial operations depend on vast amounts of technical knowledge spread across multiple systems and formats:
- OEM manuals and equipment handbooks
- Maintenance logs and work orders
- SOPs and safety procedures
- Regulatory and compliance documents
- Inspection and incident reports

In most plants, this information is fragmented, difficult to search, and slow to retrieve during downtime events. The result is delayed troubleshooting, inconsistent decisions, and avoidable safety and compliance risks.

---

## Our Solution

Industrial Brain combines retrieval-augmented generation, knowledge graph intelligence, and a human-in-the-loop troubleshooting interface to create a practical AI copilot for plant operations.

It can:
- Retrieve relevant technical guidance from internal knowledge bases
- Provide cited answers grounded in maintenance and compliance documents
- Link assets, manuals, SOPs, and incidents through an interactive knowledge graph
- Support root cause analysis for equipment issues
- Highlight safety and LOTO-relevant guidance when needed

---

## Key Features

### 1. Intelligent Knowledge Retrieval
- Ingests documents from the KB knowledge base
- Searches across manuals, SOPs, inspections, and regulatory documents
- Returns responses with evidence-backed references

### 2. Industrial Knowledge Graph
- Connects assets, documents, work orders, and safety information
- Makes relationships visible for better operational understanding
- Supports visual exploration of plant knowledge

### 3. Maintenance and RCA Support
- Helps teams analyze recurring equipment issues
- Combines historical maintenance context with technical documentation
- Supports structured troubleshooting and corrective action workflows

### 4. Safety and Compliance Awareness
- Surfaces relevant SOP and LOTO guidance
- Supports regulatory awareness for plant operations
- Encourages safer and more compliant decision-making

---

## Why This Matters

Industrial Brain is designed to reduce downtime, improve knowledge reuse, and make critical operational intelligence available when it is needed most. It helps organizations move from reactive problem-solving to proactive, evidence-based operations.

This solution is especially valuable for:
- Manufacturing plants
- Energy and utilities
- Oil and gas operations
- Heavy engineering and infrastructure environments

---

## Tech Stack

- Backend: Python, FastAPI
- Frontend: React, Vite, TypeScript, Tailwind CSS
- Search and retrieval: RAG-style document retrieval
- Knowledge representation: Graph-based reasoning over plant knowledge
- Storage: SQLite fallback with optional Docker-backed services

---

## Project Structure

```text
backend/        # API, document retrieval, reasoning engine
frontend/       # Web interface for querying and exploring data
KB/             # Knowledge base documents and operational content
design/         # Solution design and product concept assets
docker-compose.yml  # Optional service orchestration
```

---

## Quick Start

### 1. Start the backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python seed_data.py
uvicorn main:app --reload
```

### 2. Start the frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Open the app
- Backend API: http://localhost:8000
- Frontend UI: http://localhost:5173

---

## Demo Flow

1. Load operational documents from the KB folder
2. Ask a plant or maintenance question through the interface
3. Receive an AI-generated answer grounded in the available documents
4. Explore related assets and knowledge graph connections
5. Use the RCA workflow for troubleshooting support

---

## Impact

Industrial Brain demonstrates how AI can make industrial knowledge accessible, trustworthy, and actionable. It is a strong example of how generative AI can support safer operations, faster incident response, and more efficient maintenance decision-making.

---

## Future Scope

- Integration with live maintenance and ERP systems
- Multi-language support for plant teams
- Advanced anomaly detection and predictive maintenance workflows
- Expanded compliance and audit reporting features

---

## Summary

Industrial Brain brings together AI, industrial knowledge, and operations context to create a practical digital copilot for modern plants. It is built to be explainable, useful in real-world operations, and ready for further scaling in enterprise environments.
