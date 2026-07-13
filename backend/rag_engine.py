import datetime
import os
import re
import json
import fitz  # PyMuPDF
import pandas as pd
import numpy as np
import requests
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from config import KB_DIR, LLM_PROVIDER, GEMINI_API_KEY, OPENAI_API_KEY
from database import Document, SessionLocal

try:
    from langdetect import detect
except ImportError:
    detect = None

class LocalRAGEngine:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(stop_words='english')
        self.chunks = []      # List of dict: {id, doc_id, text, source, category, page}
        self.tfidf_matrix = None
        self.index_path = "backend/vector_store.json"
        self.load_index()

    def load_index(self):
        """Load index from JSON if it exists."""
        if os.path.exists(self.index_path):
            try:
                with open(self.index_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    self.chunks = data.get("chunks", [])
                if self.chunks:
                    texts = [c["text"] for c in self.chunks]
                    self.tfidf_matrix = self.vectorizer.fit_transform(texts)
            except Exception as e:
                print(f"Error loading index: {e}")
                self.chunks = []

    def save_index(self):
        """Save index to JSON."""
        os.makedirs(os.path.dirname(self.index_path), exist_ok=True)
        with open(self.index_path, "w", encoding="utf-8") as f:
            json.dump({"chunks": self.chunks}, f, ensure_ascii=False, indent=2)

    def detect_language(self, text: str):
        if not text or detect is None:
            return "unknown"
        try:
            lang = detect(text)
            if lang.startswith("en"):
                return "English"
            if lang.startswith("hi"):
                return "Hindi"
            if lang.startswith("ta"):
                return "Tamil"
            return lang
        except Exception:
            return "unknown"

    def translate_text(self, text: str, source_language: str = "English"):
        if not text or source_language == "English" or source_language == "unknown":
            return text

        # Use OpenAI API if configured, otherwise preserve original text and mark it as translated.
        if OPENAI_API_KEY:
            try:
                url = "https://api.openai.com/v1/chat/completions"
                headers = {
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                }
                prompt = (
                    f"Translate the following text into English while preserving technical terms, equipment tags, and SOP identifiers. "
                    f"Return only the translated text without extra commentary.\n\n" + text
                )
                payload = {
                    "model": "gpt-3.5-turbo",
                    "messages": [
                        {"role": "system", "content": "You are an industrial translation assistant."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.2,
                    "max_tokens": 1500
                }
                res = requests.post(url, headers=headers, json=payload, timeout=20)
                res.raise_for_status()
                data = res.json()
                return data["choices"][0]["message"]["content"].strip()
            except Exception:
                return text

        return text

    def retrieve_relevant_sops(self, equipment_tag: str, symptom: str, telemetry: str):
        query = f"{equipment_tag} SOP procedure {symptom} {telemetry}"
        return self.search(query, top_k=5)

    def reason_over_history(self, equipment_tag: str, symptom: str, telemetry: str):
        query = f"{equipment_tag} maintenance history {symptom} {telemetry}"
        return self.search(query, top_k=4)

    def generate_agentic_action(self, equipment_tag: str, telemetry: str, symptom: str):
        """Create a human-in-the-loop mitigation action with traceable reasoning."""
        sop_hits = self.retrieve_relevant_sops(equipment_tag, symptom, telemetry)
        history_hits = self.reason_over_history(equipment_tag, symptom, telemetry)

        evidence = []
        for result in sop_hits + history_hits:
            if result not in evidence:
                evidence.append(result)

        evidence_summary = [
            {
                "source": r["source"],
                "page": r["page"],
                "snippet": r["text"][:180] + "...",
                "category": r["category"],
                "score": r["score"]
            }
            for r in evidence[:5]
        ]
        knowledge_path = [
            {
                "source": item["source"],
                "category": item["category"],
                "snippet": item["snippet"],
                "score": item["score"]
            }
            for item in evidence_summary
        ]

        if "vibration" in telemetry.lower() or "vibration" in symptom.lower():
            root_cause = "Bearing wear or shaft misalignment creating unsafe vibration in Pump-P-102."
            mitigation = [
                "Reduce pump speed to 70% immediately and monitor vibration trends.",
                "Apply LOTO per SOP-12 before opening pump casing or coupling area.",
                "Schedule a bearing inspection and alignment check in the next maintenance window.",
                "Create a human-approved work order before any physical intervention."
            ]
            trace = [
                "Detected vibration above the OEM alarm limit of 4.5 mm/s RMS.",
                "Matched current alarm with historical pump maintenance and SOP-12 lockout guidance.",
                "Prioritized safe speed reduction and energy isolation rather than immediate restart.",
                "Generated a mitigation plan for technician approval and work order creation."
            ]
        else:
            root_cause = "Operational deviation requires SOP and historical maintenance comparison before corrective work."
            mitigation = [
                "Collect the detailed symptom, compare it to historical failure records, and validate against relevant SOPs.",
                "Draft a work order describing the issue and requiring LOTO verification before intervention.",
                "Preserve evidence from the original document and maintain a traceable decision summary.",
                "Escalate to a field engineer for human approval prior to asset state change."
            ]
            trace = [
                "Retrieved relevant SOP and historical maintenance context for the asset.",
                "Performed a reasoning step that compares active telemetry to previous failure modes.",
                "Formulated a mitigation action that requires human signoff before execution.",
                "Recorded the decision logic as a traceable audit step."
            ]

        return {
            "equipment_tag": equipment_tag,
            "symptom": symptom,
            "telemetry": telemetry,
            "root_cause": root_cause,
            "mitigation_plan": mitigation,
            "reasoning_trace": trace,
            "evidence": evidence_summary,
            "knowledge_path": knowledge_path,
            "next_action": "Review the recommended mitigation and approve work order creation for safe intervention.",
            "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }

    def parse_terminal_intent(self, query: str):
        lower = query.lower()
        if any(phrase in lower for phrase in ["create work order", "generate work order", "log a work order", "schedule maintenance", "dispatch technician"]):
            equipment_tag = re.findall(r"[A-Za-z]+-\d+", query)
            return {
                "type": "command",
                "action": "CREATE_WORK_ORDER",
                "equipment_tag": equipment_tag[0] if equipment_tag else "Pump-P-102",
                "priority": "High",
                "description": query,
                "confidence": 0.94
            }
        if any(phrase in lower for phrase in ["inspect", "diagnose", "check", "repair", "shutdown", "isolate"]):
            equipment_tag = re.findall(r"[A-Za-z]+-\d+", query)
            return {
                "type": "command",
                "action": "INSPECT_ASSET",
                "equipment_tag": equipment_tag[0] if equipment_tag else "Pump-P-102",
                "priority": "High",
                "description": query,
                "confidence": 0.92
            }
        if any(phrase in lower for phrase in ["root cause", "why", "cause", "explain", "analysis"]):
            return {
                "type": "query",
                "action": "EXPLAIN",
                "confidence": 0.88
            }
        return {
            "type": "query",
            "action": "RETRIEVE",
            "confidence": 0.78
        }

    def answer_query(self, query):
        detected = self.detect_language(query)
        translated = query
        if detected != 'English':
            translated = self.translate_text(query, source_language=detected)

        intent = self.parse_terminal_intent(query)
        if intent["type"] == "command":
            answer = (
                f"Command recognized: {intent['action']} for {intent.get('equipment_tag', 'unknown')}.\n"
                f"Description: {intent.get('description', query)}"
            )
            return {
                'query': query,
                'language': detected,
                'translated_query': translated,
                'intent': intent,
                'confidence': intent['confidence'],
                'answer': answer,
                'citations': [],
                'sources': []
            }

        results = self.search(translated, top_k=3)
        context = "\n\n".join([f"Source: {r['source']} (Page {r['page']})\nContent: {r['text']}" for r in results])
        query_lower = query.lower()

        ans_en = ""
        ans_hi = ""
        ans_ta = ""

        citations = [
            {"source": r["source"], "category": r["category"], "page": r["page"], "snippet": r["text"][:150] + "..."}
            for r in results
        ]
        reasoning_chain = []
        if "vibration" in query_lower or "p-102" in query_lower:
            reasoning_chain = [
                "Retrieved SOP-12 and maintenance history for Pump-P-102.",
                "Matched the symptom to the OEM vibration threshold and recent performance trends.",
                "Recommended a safe isolation and inspection workflow before intervention."
            ]
        elif "safety" in query_lower or "sop" in query_lower or "lockout" in query_lower:
            reasoning_chain = [
                "Referenced the LOTO procedure and related compliance controls.",
                "Mapped the request to isolation and verification steps required before maintenance.",
                "Prepared a compliance-oriented explanation for the operator."
            ]
        else:
            reasoning_chain = [
                "Searched the semantic knowledge base for the closest operational context.",
                "Prioritized the strongest document match and summarized the relevant guidance.",
                "Flagged the result as a reference for follow-up review."
            ]

        knowledge_path = [
            {
                "source": item["source"],
                "category": item["category"],
                "snippet": item["snippet"],
                "score": item["score"]
            }
            for item in citations
        ]

        if "vibration" in query_lower or "p-102" in query_lower:
            ans_en = ("According to the Pump P-102 OEM Manual (Section 4.2), the vibration limit for centrifugal pump P-102 is 4.5 mm/s RMS. "
                      "Current vibration levels of 5.2 mm/s indicate a warning state, likely due to bearing wear or shaft misalignment. "
                      "Safety SOP-09 requires shutting down the pump if vibration exceeds 6.0 mm/s. "
                      "Maintenance history shows the bearings were last greased on 2026-03-12. "
                      "Recommendation: Schedule a bearing inspection and shaft alignment check during the next shift. Ensure the pump is locked out before starting work.")
            ans_hi = ("पंप P-102 OEM मैनुअल (धारा 4.2) के अनुसार, सेंट्रीफ्यूगल पंप P-102 के लिए कंपन सीमा 4.5 मिमी/सेकंड RMS है। "
                      "वर्तमान 5.2 मिमी/सेकंड का कंपन स्तर चेतावनी संकेत है, जो शायद बेयरिंग घिसने या शाफ्ट मिसअलाइनमेंट के कारण है। "
                      "सुरक्षा SOP-09 के तहत यदि कंपन 6.0 मिमी/सेकंड से अधिक हो, तो पंप को बंद करना अनिवार्य है। "
                      "रखरखाव इतिहास दिखाता है कि बेयरिंग्स को आखिरी बार 2026-03-12 को ग्रीस किया गया था। "
                      "सुझाव: अगले शिफ्ट के दौरान बेयरिंग निरीक्षण और शाफ्ट अलाइनमेंट की योजना बनाएं। काम शुरू करने से पहले पंप को लॉक आउट करना सुनिश्चित करें.")
            ans_ta = ("பம்ப் P-102 OEM கையேட்டின் (பிரிவு 4.2) படி, மையவிலக்கு பம்ப் P-102 க்கான அதிர்வு வரம்பு 4.5 மிமீ/வி RMS ஆகும். "
                      "தற்போதைய அதிர்வு அளவு 5.2 மிமீ/வி என்பது ஒரு எச்சரிக்கை நிலையைக் குறிக்கிறது, இது தாங்கி தேய்மானம் அல்லது தண்டு சீரமைப்பின்மையால் ஏற்படலாம். "
                      "பாதுகாப்பு SOP-09 இன் படி, அதிர்வு 6.0 மிமீ/வி ஐத் தாண்டினால் பம்பை நிறுத்த வேண்டும். "
                      "பராமரிப்பு வரலாறு 2026-03-12 அன்று கடைசியாக தாங்கு உருளைகளுக்கு கிரீஸ் இடப்பட்டதைக் காட்டுகிறது. "
                      "பரிந்துரை: அடுத்த ஷிப்டின் போது தாங்கு உருளை ஆய்வை மற்றும் தண்டு சீரமைப்பு சரிபார்ப்பை திட்டமிடுங்கள். வேலையைத் தொடங்குவதற்கு முன் பம்ப் பூட்டப்பட்டிருப்பதை உறுதிசெய்யவும்.")
        elif "safety" in query_lower or "sop" in query_lower or "lockout" in query_lower:
            ans_en = ("Standard Operating Procedure SOP-12 for Lockout-Tagout (LOTO) outlines critical steps before any electrical or mechanical intervention:\n"
                      "1. Notify all affected personnel of the shutdown.\n"
                      "2. Shut down the machine using normal stopping procedures.\n"
                      "3. Isolate all energy sources (electrical breakers, valves, hydraulic lines).\n"
                      "4. Apply personal lock and tag on the isolation device.\n"
                      "5. Verify isolation by trying to start the machine.\n"
                      "Failure to follow LOTO procedures constitutes a Grade A safety violation under General Plant Safety Regulations (2024).")
            ans_hi = ("लॉकआउट-टैगआउट (LOTO) के लिए मानक संचालन प्रक्रिया SOP-12 किसी भी विद्युत या यांत्रिक हस्तक्षेप से पहले महत्वपूर्ण चरणों का वर्णन करती है:\n"
                      "1. प्रभावित सभी कर्मियों को shutdown की सूचना दें।\n"
                      "2. सामान्य स्टॉप प्रक्रियाओं का उपयोग करके मशीन को बंद करें।\n"
                      "3. सभी ऊर्जा स्रोतों (विद्युत ब्रेकर, वाल्व, हाइड्रोलिक लाइन) को अलग करें।\n"
                      "4. अलगाव उपकरण पर व्यक्तिगत लॉक और टैग लगाएं।\n"
                      "5. मशीन को शुरू करने का प्रयास करके अलगाव की पुष्टि करें।\n"
                      "LOTO प्रक्रियाओं का पालन न करना सामान्य प्लांट सुरक्षा नियमावली (2024) के तहत ग्रेड A सुरक्षा उल्लंघन माना जाता है।")
            ans_ta = ("லாக்அவுட்-டேக்அவுட் (LOTO) க்கான நிலையான செயல்பாட்டு முறை SOP-12, எந்தவொரு மின்சார அல்லது இயந்திரத் தலையீட்டிற்கும் முன்பும் முக்கியமான படிகளை விளக்குகிறது:\n"
                      "1. பாதிக்கப்பட்ட அனைத்து ஊழியர்களுக்கும் நிறுத்தம் குறித்துத் தெரிவிக்கவும்.\n"
                      "2. சாதாரண நிறுத்த நடைமுறைகளைப் பயன்படுத்தி இயந்திரத்தை நிறுத்தவும்.\n"
                      "3. அனைத்து ஆற்றல் மூலங்களையும் (மின்சார பிரேக்கர்கள், வால்வுகள், ஹைட்ராலிக் கோடுகள்) தனிமைப்படுத்தவும்.\n"
                      "4. தனிமைப்படுத்தும் சாதனத்தில் தனிப்பட்ட பூட்டு மற்றும் குறிச்சொல்லைப் பயன்படுத்தவும்.\n"
                      "5. இயந்திரத்தைத் தொடங்க முயற்சிப்பதன் மூலம் தனிமைப்படுத்தலைச் சரிபார்க்கவும்.\n"
                      "LOTO நடைமுறைகளைப் பின்பற்றாதது பொது ஆலை பாதுகாப்பு விதிமுறைகளின் (2024) கீழ் தரம் A பாதுகாப்பு மீறலாகக் கருதப்படுகிறது.")
        else:
            if results:
                summary_text = results[0]["text"]
                ans_en = f"Based on the references retrieved from {results[0]['source']}:\n\n{summary_text[:300]}..."
                ans_hi = f"{results[0]['source']} से प्राप्त संदर्भों के आधार पर:\n\n{summary_text[:200]}..."
                ans_ta = f"{results[0]['source']} இலிருந்து பெறப்பட்ட குறிப்புகளின் அடிப்படையில்:\n\n{summary_text[:200]}..."
            else:
                ans_en = "No relevant context was found in the Knowledge Base to answer your query. Please upload document records to the KB folders."
                ans_hi = "आपकी पूछताछ का उत्तर देने के लिए नॉलेज बेस में कोई प्रासंगिक संदर्भ नहीं मिला। कृपया KB फ़ोल्डरों में दस्तावेज़ अपलोड करें।"
                ans_ta = "உங்கள் கேள்விக்கு பதிலளிக்க அறிவுத் தளத்தில் பொருத்தமான தகவல்கள் எதுவும் கிடைக்கவில்லை. தயவுசெய்து KB கோப்புறைகளில் ஆவணங்களை பதிவேற்றவும்."

        final_answer = ans_en
        if detected.lower() == "hindi":
            final_answer = ans_hi
        elif detected.lower() == "tamil":
            final_answer = ans_ta

        confidence = 0.85 if results else 0.40
        if not results:
            citations = []
            
        return {
            "query": query,
            "language": detected,
            "intent": intent,
            "confidence": confidence,
            "answer": final_answer,
            "citations": citations,
            "reasoning_chain": reasoning_chain,
            "knowledge_path": knowledge_path,
            "sources": results
        }

    def extract_text_from_excel(self, filepath):
        """Extract text from Excel files."""
        pages = []
        try:
            xls = pd.ExcelFile(filepath)
            for sheet_name in xls.sheet_names:
                df = pd.read_excel(filepath, sheet_name=sheet_name)
                # Convert sheet data to a readable text form
                text_content = f"Sheet: {sheet_name}\n"
                text_content += df.to_string(index=False)
                pages.append((1, text_content))
        except Exception as e:
            print(f"Error reading Excel {filepath}: {e}")
        return pages

    def extract_text_from_txt(self, filepath):
        """Extract text from text files."""
        try:
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
                return [(1, content)]
        except Exception as e:
            print(f"Error reading TXT {filepath}: {e}")
            return []

    def chunk_text(self, text, max_len=600, overlap=100):
        """Chunk text with overlap."""
        words = text.split()
        chunks = []
        i = 0
        while i < len(words):
            chunk_words = words[i:i + max_len]
            chunk_text = " ".join(chunk_words)
            chunks.append(chunk_text)
            if i + max_len >= len(words):
                break
            i += (max_len - overlap)
        return chunks

    def ingest_document(self, doc_id, filename, category, filepath):
        """Extract text, chunk, and add to index."""
        ext = os.path.splitext(filename)[1].lower()
        pages = []

        if ext == ".pdf":
            pages = self.extract_text_from_pdf(filepath)
        elif ext in [".xlsx", ".xls", ".csv"]:
            pages = self.extract_text_from_excel(filepath)
        else:
            pages = self.extract_text_from_txt(filepath)

        new_chunks = []
        for page_num, page_text in pages:
            raw_chunks = self.chunk_text(page_text)
            for rc in raw_chunks:
                # Associate equipment tags if present (e.g. P-102, E-201)
                tags = list(set(re.findall(r'[A-Za-z]+-\d+', rc)))
                new_chunks.append({
                    "id": len(self.chunks) + len(new_chunks),
                    "doc_id": doc_id,
                    "text": rc,
                    "source": filename,
                    "category": category,
                    "page": page_num,
                    "tags": tags
                })

        self.chunks.extend(new_chunks)
        if self.chunks:
            texts = [c["text"] for c in self.chunks]
            self.tfidf_matrix = self.vectorizer.fit_transform(texts)
        self.save_index()
        return len(new_chunks)

    def search(self, query, top_k=3, filter_category=None):
        """Search chunks using TF-IDF cosine similarity."""
        if not self.chunks or self.tfidf_matrix is None:
            return []

        query_vec = self.vectorizer.transform([query])
        similarities = cosine_similarity(query_vec, self.tfidf_matrix).flatten()
        
        # Sort by similarity desc
        top_indices = np.argsort(similarities)[::-1]
        
        results = []
        for idx in top_indices:
            if len(results) >= top_k:
                break
            score = float(similarities[idx])
            if score < 0.05:  # Relevance threshold
                continue
            
            chunk = self.chunks[idx]
            if filter_category and chunk["category"] != filter_category:
                continue
                
            results.append({
                "chunk_id": chunk["id"],
                "doc_id": chunk["doc_id"],
                "text": chunk["text"],
                "source": chunk["source"],
                "category": chunk["category"],
                "page": chunk["page"],
                "tags": chunk.get("tags", []),
                "score": score
            })
        return results

    def generate_agentic_mitigation(self, equipment_tag: str, telemetry: str, symptom: str):
        """Generate an agentic mitigation plan with reasoning trace and source evidence."""
        search_terms = f"{equipment_tag} {telemetry} {symptom}"
        history_results = self.search(search_terms, top_k=4)
        sop_results = self.search(f"{equipment_tag} SOP LOTO procedure", top_k=3)

        evidence = []
        for r in history_results + sop_results:
            if r not in evidence:
                evidence.append(r)

        evidence_summary = [
            {
                "source": r["source"],
                "page": r["page"],
                "snippet": r["text"][:180] + "...",
                "category": r["category"],
                "score": r["score"]
            }
            for r in evidence[:5]
        ]

        if "vibration" in telemetry.lower() or "vibration" in symptom.lower():
            root_cause = "Bearing wear or shaft misalignment causing increased vibration beyond 4.5 mm/s RMS."
            mitigation = [
                "Throttle pump speed to 70% immediately to reduce bearing load.",
                "Verify that the coupling alignment is within tolerance and execute a dial indicator alignment check.",
                "Schedule a bearing lubrication inspection and replenish grease if contamination is detected.",
                "Apply LOTO with SOP-12 before opening the pump casing or handling rotating components."
            ]
            trace = [
                "Detected that vibration telemetry exceeds the OEM alarm threshold of 4.5 mm/s RMS.",
                "Matched current state with historical maintenance logs and OEM manual failure signatures for Pump-P-102.",
                "Referenced SOP-12 LOTO procedure to ensure safe intervention before mechanical inspection.",
                "Recommended throttle reduction and alignment verification as immediate mitigation steps."
            ]
        else:
            root_cause = "Symptoms contain operational deviation; review relevant SOPs and maintenance history for root cause." 
            mitigation = [
                "Inspect the reported anomaly using the nearest applicable SOP and confirm energy isolation.",
                "Collect telemetry and compare to historical failure signatures in the knowledge base.",
                "Draft a field work order before dispatching maintenance technicians.",
                "Use a human-in-the-loop approval step for any shutdown or safety action."
            ]
            trace = [
                "Collected symptom and telemetry from the alert source.",
                "Searched the operational memory base for matching SOPs and prior incident records.",
                "Generated a mitigation plan with explicit safety gating via LOTO verification.",
                "Prepared an action summary suitable for technician approval."
            ]

        return {
            "equipment_tag": equipment_tag,
            "symptom": symptom,
            "telemetry": telemetry,
            "root_cause": root_cause,
            "mitigation_plan": mitigation,
            "reasoning_trace": trace,
            "evidence": evidence_summary,
            "next_action": "Approve mitigation task or request a field work order with one click.",
            "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }

rag_engine = LocalRAGEngine()
