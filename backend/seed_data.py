import os
import json
import datetime
from sqlalchemy.orm import Session

from config import KB_DIR
from database import init_db, SessionLocal, Equipment, Document, WorkOrder, AuditLog, LockoutStatus
from rag_engine import rag_engine
from kg_engine import kg_engine

# Mock Documents Content
MOCK_DOCUMENTS = {
    "Regulations/Factory_Act_1948_Section_21.txt": 
        "Factory Act (1948) Section 21: Fencing of Machinery.\n"
        "Every moving part of a prime mover, flywheel, water-wheel or turbine must be securely fenced "
        "by safeguards of substantial construction. Rotating machinery couplings (like centrifugal pump shafts) "
        "must be fully enclosed using steel mesh guard shields to prevent contact. Any work conducted on "
        "unfenced machinery is a strict statutory violation. Plant managers must document daily inspections of safeguards.",
        
    "Regulations/OISD_STD_115_Energy_Isolation.txt":
        "OISD-STD-115 Section 5: Lockout-Tagout (LOTO) and Energy Isolation.\n"
        "Safety requirements for hydrocarbon processing plants. Before any maintenance work begins, "
        "all sources of hazardous energy (electrical breakers, high-pressure steam, hazardous chemicals, hydraulic fluid) "
        "must be isolated and locked out. Each team member must apply their personal padlock and tag to the main breaker. "
        "Lockout keys must remain in possession of the worker. Verification of zero energy state is mandatory before permit release.",
        
    "SOPs/SOP-09_Rotating_Equipment_Guarding.txt":
        "Standard Operating Procedure SOP-09: Rotating Machinery Coupling Guarding.\n"
        "Revision: 2025. Standard for guard installation on motor-pump couplings. "
        "1. Coupling guard must be manufactured from carbon steel or non-sparking aluminum.\n"
        "2. Radial clearance between coupling and guard must be minimum 25 mm.\n"
        "3. Bolts must be torqued to 35 Nm. No loose guard plates are permitted during operation.\n"
        "4. This SOP directly aligns with Section 21 of the Factory Act (1948) to guarantee operator safety.",
        
    "SOPs/SOP-12_LOTO_Procedure.txt":
        "Standard Operating Procedure SOP-12: Lockout-Tagout (LOTO) and Energy Isolation.\n"
        "Revision: 2026. Step-by-step checklist:\n"
        "1. Identify all energy sources. Check drawings P-102-PID.\n"
        "2. Notify operations. Obtain signed permit-to-work.\n"
        "3. Shut down pump P-102 using local control panel stop push-button.\n"
        "4. Switch off breaker BKR-102 at MCC panel room-B. Lock and tag.\n"
        "5. Close inlet suction valve V-102 and discharge valve V-103. Apply wheel lock chains.\n"
        "6. Release pressure via bleed valve V-104.\n"
        "7. Attempt local restart to verify zero energy. Ensure lockout key is with the lead technician.",

    "OEM Manuals/Pump_P102_OEM_Manual.txt":
        "OEM Operation Manual for Kirloskar DB 32/13 Centrifugal Pump (Pump P-102).\n"
        "Critical Specifications:\n"
        "- Design Flow Rate: 120 cubic meters per hour.\n"
        "- Rated Speed: 1450 RPM. Motor Rating: 45 kW.\n"
        "- Maximum Working Pressure: 10 bar.\n"
        "- Vibration Alarm Limit: 4.5 mm/s RMS (Velocity).\n"
        "- Vibration Shutdown Trip Limit: 6.0 mm/s RMS.\n"
        "- Bearing Lubrication: Lithium soap grease (Type NLGI-2). Repack every 2000 operating hours or 6 months.\n"
        "- Bearing Radial Clearance Limit: 0.08 mm. Exceeding this limit causes excessive shaft runout and seal wear.",

    "Maintenance History/P102_Maintenance_Log_2026.txt":
        "Maintenance Log: Centrifugal Pump P-102.\n"
        "- 2026-01-15: Mechanical seal replaced due to leakage (WO-2026-001).\n"
        "- 2026-03-12: Bearing grease replenished. Used shell gadus NLGI-2. Checked coupling alignment. Radial offset was 0.02 mm (WO-2026-004).\n"
        "- 2026-05-18: Visual inspection of coupling guard. Found structural bolt secure (WO-2026-007).\n"
        "- Current condition: Normal operating temperature is 68C. Current vibration telemetry is 5.2 mm/s RMS (Warning range)."
}

def seed_database():
    print("Seeding database...")
    init_db()
    db: Session = SessionLocal()
    
    # 1. Clear existing tables to prevent duplicate entries
    db.query(WorkOrder).delete()
    db.query(Document).delete()
    db.query(Equipment).delete()
    db.query(AuditLog).delete()
    db.commit()

    # 2. Seed Equipment
    equip_list = [
        Equipment(
            tag="Pump-P-102",
            name="Centrifugal Water Pump P-102",
            model="Kirloskar DB 32/13",
            location="Utility Block, Level 1",
            critical_parameters=json.dumps({
                "vibration_limit": "4.5 mm/s RMS",
                "temp_limit": "75C",
                "max_pressure": "10 bar"
            }),
            health_index=72,
            status="Warning",
            last_inspection_date="2026-05-18"
        ),
        Equipment(
            tag="Motor-M-102",
            name="Three-Phase Induction Motor M-102",
            model="Siemens 1LA7",
            location="Utility Block, Level 1",
            critical_parameters=json.dumps({
                "current_limit": "80 A",
                "insulation_class": "Class F",
                "max_temp": "85C"
            }),
            health_index=95,
            status="Healthy",
            last_inspection_date="2026-04-10"
        ),
        Equipment(
            tag="Valve-V-201",
            name="Control Valve V-201",
            model="Fisher ET",
            location="Reformer Station A",
            critical_parameters=json.dumps({
                "pressure_rating": "ANSI 300",
                "travel_range": "0-50 mm"
            }),
            health_index=88,
            status="Healthy",
            last_inspection_date="2026-06-01"
        )
    ]
    db.add_all(equip_list)
    db.commit()
    print("Seeded equipment.")

    # 3. Write Mock Files to KB Folder and Seed Documents
    for rel_path, content in MOCK_DOCUMENTS.items():
        full_path = os.path.join(KB_DIR, rel_path)
        os.makedirs(os.path.dirname(full_path), exist_ok=True)
        with open(full_path, "w", encoding="utf-8") as f:
            f.write(content)
            
        category = rel_path.split("/")[0]
        filename = rel_path.split("/")[1]
        
        doc = Document(
            title=filename,
            category=category,
            filepath=full_path,
            file_size=len(content),
            upload_date=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            status="Processing"
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        
        # Ingest to RAG engine
        chunks_added = rag_engine.ingest_document(doc.id, filename, category, full_path)
        doc.chunk_count = chunks_added
        doc.status = "Indexed"
        db.commit()
        
    print("Created mock files and indexed documents in RAG.")

    # 4. Seed Work Orders
    wo_list = [
        WorkOrder(
            id="WO-2026-001",
            equipment_tag="Pump-P-102",
            description="Replaced worn mechanical seal assembly due to gland fluid leakage.",
            priority="High",
            assigned_engineer="S. Nair",
            status="Completed",
            created_at="2026-01-14",
            resolution="Fitted cartridge mechanical seal. Tested runout: 0.01mm. Leakage ceased."
        ),
        WorkOrder(
            id="WO-2026-004",
            equipment_tag="Pump-P-102",
            description="Replenish bearing grease during routine bi-annual maintenance checklist.",
            priority="Medium",
            assigned_engineer="M. Pillai",
            status="Completed",
            created_at="2026-03-12",
            resolution="Lubrication topped up with Shell Gadus NLGI-2. Vibration levels at 3.8 mm/s."
        ),
        WorkOrder(
            id="WO-2026-007",
            equipment_tag="Pump-P-102",
            description="Inspection of rotating shaft steel guards for corrosion and bolt loosening.",
            priority="Low",
            assigned_engineer="D. Roy",
            status="Completed",
            created_at="2026-05-18",
            resolution="Tightened mounting flange bolts. Guard structure normal. Mapped to SOP-09."
        )
    ]
    db.add_all(wo_list)
    db.commit()
    print("Seeded work orders.")

    # 5. Populate Knowledge Graph
    # Add assets
    for eq in equip_list:
        kg_engine.add_node(eq.tag, "Asset", {"tag": eq.tag, "name": eq.name, "status": eq.status})
        
    # Add document category nodes
    categories = ["Regulations", "SOPs", "OEM Manuals", "Maintenance History"]
    for cat in categories:
        kg_engine.add_node(cat, "Category", {"name": cat})
        
    # Add documents and map relationships
    docs_db = db.query(Document).all()
    for d in docs_db:
        kg_engine.add_node(f"doc_{d.id}", "Document", {
            "title": d.title,
            "category": d.category,
            "filepath": d.filepath,
            "size": d.file_size
        })
        kg_engine.add_edge(f"doc_{d.id}", d.category, "IN_CATEGORY")
        
        # Manually link documents to assets based on keyword/relevance
        if "P102" in d.title or "Pump_P102" in d.title:
            kg_engine.add_edge(f"doc_{d.id}", "Pump-P-102", "REFERENCES")
        if "LOTO" in d.title:
            kg_engine.add_edge(f"doc_{d.id}", "Pump-P-102", "SAFETY_RULE")
            kg_engine.add_edge(f"doc_{d.id}", "Motor-M-102", "SAFETY_RULE")
        if "Section_21" in d.title:
            kg_engine.add_edge(f"doc_{d.id}", "SOPs", "REGULATES")
            
    # Add work orders and map
    wos_db = db.query(WorkOrder).all()
    for wo in wos_db:
        kg_engine.add_node(wo.id, "WorkOrder", {
            "id": wo.id,
            "description": wo.description,
            "priority": wo.priority,
            "status": wo.status,
            "created_at": wo.created_at
        })
        kg_engine.add_edge(wo.id, wo.equipment_tag, "AFFECTS")

    # Seed default lockout state for demonstration
    db.add(LockoutStatus(
        equipment_tag="Pump-P-102",
        status="Locked",
        technician="Lead Technician",
        updated_at=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        notes="Initial lockout state for Pump-P-102 is active until safe intervention is confirmed."
    ))
    db.commit()

    # Add audit log
    audit = AuditLog(
        timestamp=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        user_action="System Seeded",
        details="Initial system database and knowledge graph seed completed successfully."
    )
    db.add(audit)
    db.commit()
    
    db.close()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    seed_database()
