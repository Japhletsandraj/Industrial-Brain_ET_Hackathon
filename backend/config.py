import os
from dotenv import load_dotenv

# Load env variables
load_dotenv()

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./industrial_brain.db")

# Vector DB configuration
QDRANT_HOST = os.getenv("QDRANT_HOST", "localhost")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", "6333"))

# Neo4j configuration
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "neo4jpassword")

# AI Settings
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "mock") # "gemini", "openai", "ollama", "mock"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:latest")

# Knowledge Base local directory
KB_DIR = os.getenv("KB_DIR", "../KB")

# LOTO enforcement webhook destination (optional)
LOTO_NOTIFICATION_URL = os.getenv("LOTO_NOTIFICATION_URL", "")
