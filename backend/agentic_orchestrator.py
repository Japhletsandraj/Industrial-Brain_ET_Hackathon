import datetime
from rag_engine import rag_engine

class AgenticOrchestrator:
    def __init__(self, rag_engine):
        self.rag_engine = rag_engine

    def analyze_alert(self, equipment_tag: str, telemetry: str, symptom: str):
        plan = self.rag_engine.generate_agentic_action(equipment_tag, telemetry, symptom)
        plan["agent"] = "AgenticOrchestrator"
        plan["decision_summary"] = (
            f"Alert processed for {equipment_tag} using the orchestrator reasoning loop. "
            "The plan is prepared for human review before any physical intervention."
        )
        return plan

    def build_proactive_task(self, equipment_tag: str, telemetry: str, symptom: str, task_id: str):
        plan = self.analyze_alert(equipment_tag, telemetry, symptom)
        return {
            "id": task_id,
            "equipment_tag": equipment_tag,
            "title": f"Proactive mitigation for {equipment_tag}",
            "confidence": 0.92,
            "impact_hours": 5.0,
            "recommendation": plan["next_action"],
            "status": "Pending Approval",
            "reasoning_timeline": plan["reasoning_trace"],
            "root_cause": plan["root_cause"],
            "evidence": plan["evidence"],
            "knowledge_path": plan.get("knowledge_path", plan["evidence"]),
            "symptom": symptom,
            "agentic_plan": plan["mitigation_plan"],
            "timestamp": plan["timestamp"]
        }
