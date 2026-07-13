import datetime
from sqlalchemy import create_engine, Column, Integer, String, Text, ForeignKey, DateTime, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
import json

from config import DATABASE_URL

Base = declarative_base()

class Equipment(Base):
    __tablename__ = 'equipment'
    tag = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False)
    model = Column(String(100))
    location = Column(String(100))
    critical_parameters = Column(Text) # JSON string of parameter thresholds
    health_index = Column(Integer, default=100)
    status = Column(String(50), default="Healthy")
    last_inspection_date = Column(String(50))

class Document(Base):
    __tablename__ = 'documents'
    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(200), nullable=False)
    category = Column(String(100), nullable=False)
    filepath = Column(String(300), nullable=False)
    file_size = Column(Integer)
    chunk_count = Column(Integer, default=0)
    upload_date = Column(String(50))
    status = Column(String(50), default="Uploaded") # "Processing", "Indexed", "Failed"

class WorkOrder(Base):
    __tablename__ = 'work_orders'
    id = Column(String(50), primary_key=True) # e.g. WO-2026-001
    equipment_tag = Column(String(50), ForeignKey('equipment.tag'))
    description = Column(Text, nullable=False)
    priority = Column(String(20)) # High, Medium, Low
    assigned_engineer = Column(String(100))
    status = Column(String(50), default="Open") # Open, In Progress, Completed
    created_at = Column(String(50))
    resolution = Column(Text)
    
    equipment = relationship("Equipment")

class AuditLog(Base):
    __tablename__ = 'audit_logs'
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(String(50))
    user_action = Column(String(100))
    details = Column(Text)

class Feedback(Base):
    __tablename__ = 'feedbacks'
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(String(50))
    query = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    rating = Column(Integer) # 1 for Thumbs Up, -1 for Thumbs Down
    comments = Column(Text)

class LockoutStatus(Base):
    __tablename__ = 'lockout_status'
    equipment_tag = Column(String(50), ForeignKey('equipment.tag'), primary_key=True)
    status = Column(String(50), default="Locked")  # Locked, Released
    technician = Column(String(100), nullable=True)
    updated_at = Column(String(50))
    notes = Column(Text)

def _create_engine():
    if DATABASE_URL.startswith("sqlite"):
        return create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

    try:
        engine = create_engine(DATABASE_URL)
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return engine
    except Exception as exc:
        print(f"Database connection failed for {DATABASE_URL}: {exc}")
        print("Falling back to local SQLite database at ./industrial_brain.db")
        return create_engine("sqlite:///./industrial_brain.db", connect_args={"check_same_thread": False})


# Initialize engine and session
engine = _create_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
