import { useState, useEffect } from 'react';
import { 
  BookOpen, 
  CheckCircle2, 
  Database, 
  FileText, 
  HelpCircle, 
  Layers, 
  ListChecks, 
  Menu, 
  RefreshCw, 
  ShieldCheck, 
  Sparkles, 
  UserCircle, 
  X, 
  Zap, 
  Upload, 
  Play, 
  Lock, 
  Unlock, 
  ChevronRight, 
  AlertTriangle, 
  ThumbsUp, 
  ThumbsDown, 
  Search 
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000/api';

const topLinks = ['Observe', 'Understand', 'Reason', 'Recommend', 'Explain'];
const sideLinks = [
  { label: 'Mission Control', icon: Database },
  { label: 'Cognitive Asset Intelligence', icon: Zap },
  { label: 'Operational Memory', icon: BookOpen },
  { label: 'Knowledge Graph', icon: Layers },
  { label: 'Maintenance', icon: ListChecks },
  { label: 'Compliance Sentinel', icon: ShieldCheck },
];

export default function App() {
  // Navigation State
  const [activeTopLink, setActiveTopLink] = useState('Observe');
  const [activeSidebar, setActiveSidebar] = useState('Mission Control');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Global Refresh State
  const [lastRefreshed, setLastRefreshed] = useState('Never');

  // Mission Control State
  const [mcMetrics, setMcMetrics] = useState({
    plant_health: 86,
    ai_tasks: 0,
    critical_assets: 0,
    compliance_score: 96,
    knowledge_coverage: 0,
    documents: 0,
    open_work_orders: 0,
    warning_assets: 0
  });
  const [proactiveTasks, setProactiveTasks] = useState<any[]>([]);
  const [actionStatus, setActionStatus] = useState<string | null>(null);

  // Equipment Intelligence State
  const [selectedAsset, setSelectedAsset] = useState('Pump-P-102');
  const [lotoStatus, setLotoStatus] = useState<any>(null);
  const [lotoTech, setLotoTech] = useState('Duty Engineer');
  const [lotoNotes, setLotoNotes] = useState('Verifying isolation for inspection.');
  const [attemptStartResult, setAttemptStartResult] = useState<any>(null);
  
  // RCA State
  const [rcaSymptom, setRcaSymptom] = useState('High vibration on bearing housing');
  const [rcaResult, setRcaResult] = useState<any>(null);
  
  // Operational Memory (KB) State
  const [documents, setDocuments] = useState<any[]>([]);
  const [uploadCategory, setUploadCategory] = useState('SOPs');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [kbSearchQuery, setKbSearchQuery] = useState('');

  // Knowledge Graph State
  const [graphData, setGraphData] = useState<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] });
  const [graphSearch, setGraphSearch] = useState('');

  // Maintenance (Work Orders) State
  const [workOrders, setWorkOrders] = useState<any[]>([]);
  const [newWoAsset, setNewWoAsset] = useState('Pump-P-102');
  const [newWoDesc, setNewWoDesc] = useState('');
  const [newWoPriority, setNewWoPriority] = useState('Medium');
  const [newWoEngineer, setNewWoEngineer] = useState('Duty Engineer');

  // Compliance Sentinel State
  const [complianceItems, setComplianceItems] = useState<any[]>([]);

  // Copilot Chat State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<any[]>([
    {
      role: 'assistant',
      content: 'Hello, I am the Industrial Brain Asset Copilot. Ask me about pump limits, LOTO procedures, safety regulations, or maintenance history.',
      confidence: 1.0,
      citations: []
    }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);

  // Initial Data Fetching
  const fetchAllData = async () => {
    try {
      // 1. Mission Control Metrics
      const mcRes = await fetch(`${API_BASE_URL}/mission-control`);
      if (mcRes.ok) {
        const mcData = await mcRes.json();
        setMcMetrics(mcData);
      }

      // 2. Proactive Actions
      const proactiveRes = await fetch(`${API_BASE_URL}/proactive-tasks`);
      if (proactiveRes.ok) {
        const proactiveData = await proactiveRes.json();
        setProactiveTasks(proactiveData);
      }

      // 3. Work Orders
      const woRes = await fetch(`${API_BASE_URL}/workorders`);
      if (woRes.ok) {
        const woData = await woRes.json();
        setWorkOrders(woData);
      }

      // 4. Documents List
      const docsRes = await fetch(`${API_BASE_URL}/documents`);
      if (docsRes.ok) {
        const docsData = await docsRes.json();
        setDocuments(docsData);
      }

      // 5. Compliance Matrix
      const compRes = await fetch(`${API_BASE_URL}/compliance`);
      if (compRes.ok) {
        const compData = await compRes.json();
        setComplianceItems(compData);
      }

      // 6. Knowledge Graph nodes/edges
      const kgRes = await fetch(`${API_BASE_URL}/kg`);
      if (kgRes.ok) {
        const kgData = await kgRes.json();
        setGraphData(kgData);
      }

      setLastRefreshed(new Date().toLocaleTimeString());
    } catch (error) {
      console.error('Error loading API data:', error);
    }
  };

  // Fetch LOTO Status for selected asset
  const fetchLotoStatus = async (assetTag: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/lockout/${assetTag}`);
      if (res.ok) {
        const data = await res.json();
        setLotoStatus(data);
      } else {
        setLotoStatus({
          equipment_tag: assetTag,
          status: 'Released',
          technician: 'N/A',
          notes: 'No active lockout configured on this asset.'
        });
      }
      setAttemptStartResult(null);
    } catch (error) {
      console.error('Error fetching lockout status:', error);
    }
  };

  // Trigger data load on mount
  useEffect(() => {
    fetchAllData();
    // Fetch default asset lockout status
    fetchLotoStatus(selectedAsset);
  }, []);

  // Fetch lockout when selected asset changes
  useEffect(() => {
    fetchLotoStatus(selectedAsset);
  }, [selectedAsset]);

  // Update Lockout Status
  const handleUpdateLockout = async (statusText: 'Locked' | 'Released') => {
    try {
      const res = await fetch(`${API_BASE_URL}/lockout/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_tag: selectedAsset,
          status: statusText,
          technician: lotoTech,
          notes: lotoNotes
        })
      });
      if (res.ok) {
        const data = await res.json();
        setLotoStatus(data);
        fetchAllData(); // refresh metrics
      }
    } catch (error) {
      console.error('Error updating LOTO status:', error);
    }
  };

  // Attempt Start Test
  const handleAttemptStart = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/lockout/attempt-start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_tag: selectedAsset,
          requested_by: 'Control Room Operator'
        })
      });
      if (res.ok) {
        const data = await res.json();
        setAttemptStartResult(data);
        fetchAllData(); // logs start attempt audit log
      }
    } catch (error) {
      console.error('Error testing machine start:', error);
    }
  };

  // Run Root Cause Analysis (RCA)
  const handleRunRca = async () => {
    if (!rcaSymptom.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/rca`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_tag: selectedAsset,
          symptom: rcaSymptom
        })
      });
      if (res.ok) {
        const data = await res.json();
        setRcaResult(data);
      }
    } catch (error) {
      console.error('Error running RCA:', error);
    }
  };

  // Create Work Order
  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWoDesc.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/workorders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_tag: newWoAsset,
          description: newWoDesc,
          priority: newWoPriority,
          assigned_engineer: newWoEngineer
        })
      });
      if (res.ok) {
        setNewWoDesc('');
        fetchAllData(); // reload work orders list and metrics
      }
    } catch (error) {
      console.error('Error creating work order:', error);
    }
  };

  // Quick Log Work Order from RCA recommendation
  const handleQuickLogWorkOrder = async (recText: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/workorders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipment_tag: selectedAsset,
          description: `RCA Mitigation Action: ${recText}`,
          priority: 'High',
          assigned_engineer: 'Duty Engineer'
        })
      });
      if (res.ok) {
        fetchAllData();
        alert('Proactive Maintenance Work Order Logged Successfully!');
      }
    } catch (error) {
      console.error('Error logging work order:', error);
    }
  };

  // Handle Document Upload
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadStatus('Please select a file to upload first.');
      return;
    }
    setUploadStatus('Uploading and indexing file...');
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('category', uploadCategory);

      const res = await fetch(`${API_BASE_URL}/documents`, {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        setUploadStatus('Document uploaded and indexed successfully into RAG store!');
        setUploadFile(null);
        // Clear file input element
        const fileInput = document.getElementById('kb-file-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        fetchAllData();
      } else {
        const errorData = await res.json();
        setUploadStatus(`Upload failed: ${errorData.detail || 'Unknown error'}`);
      }
    } catch (error) {
      setUploadStatus(`Error connecting to server: ${error}`);
    }
  };

  // Approve Proactive Action
  const handleApproveProactive = async (actionId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/proactive-actions/${actionId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigned_engineer: 'Lead Reliability Engineer' })
      });
      if (res.ok) {
        const data = await res.json();
        setProactiveTasks((prev) => prev.filter((task) => task.id !== actionId));
        setActionStatus(data.message || 'Protocol committed and a work order was created.');
        await fetchAllData();
      } else {
        const errorData = await res.json().catch(() => ({}));
        setActionStatus(errorData.detail || 'Approval could not be completed.');
      }
    } catch (error) {
      console.error('Error approving proactive action:', error);
      setActionStatus('Approval could not be completed.');
    }
  };

  // Reject Proactive Action
  const handleRejectProactive = async (actionId: string) => {
    const reason = prompt('Please enter the reason for rejection:');
    if (reason === null) return;
    try {
      const res = await fetch(`${API_BASE_URL}/proactive-actions/${actionId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason || 'Rejected by Operations manager' })
      });
      if (res.ok) {
        setProactiveTasks((prev) => prev.filter((task) => task.id !== actionId));
        setActionStatus('Protocol rejected and removed from the pending queue.');
        await fetchAllData();
      }
    } catch (error) {
      console.error('Error rejecting proactive action:', error);
      setActionStatus('Rejection could not be completed.');
    }
  };

  // Send Chat Message to RAG Copilot
  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userQuery = chatInput;
    setChatInput('');
    setChatMessages((prev) => [...prev, { role: 'user', content: userQuery }]);
    setChatLoading(true);
    setFeedbackStatus(null);

    try {
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userQuery })
      });
      if (res.ok) {
        const data = await res.json();
        setChatMessages((prev) => [...prev, {
          role: 'assistant',
          content: data.answer,
          confidence: data.confidence,
          citations: data.citations || [],
          reasoning_chain: data.reasoning_chain || [],
          knowledge_path: data.knowledge_path || [],
          original_query: userQuery
        }]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setChatMessages((prev) => [...prev, {
        role: 'assistant',
        content: 'Error communicating with the RAG engine. Ensure the server is online.',
        confidence: 0.0,
        citations: []
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Submit Feedback Rating for Chat Response
  const handleChatFeedback = async (query: string, answer: string, ratingValue: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          answer,
          rating: ratingValue,
          comments: 'Logged via Copilot Chat overlay.'
        })
      });
      if (res.ok) {
        setFeedbackStatus(`Logged feedback (${ratingValue === 1 ? 'Thumbs Up' : 'Thumbs Down'}). Thank you!`);
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  // Render view templates based on active sidebar item
  const renderMainContent = () => {
    switch (activeSidebar) {
      case 'Mission Control':
        return (
          <div className="space-y-6">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="glass-card rounded-[24px] p-6 shadow-lg border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#4edea3]/5 rounded-full blur-2xl" />
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Knowledge Index & Procedural Alignment</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold text-[#4edea3]">{mcMetrics.plant_health}%</span>
                  <span className="text-xs text-slate-400">Alignment Score</span>
                </div>
              </div>
              <div className="glass-card rounded-[24px] p-6 shadow-lg border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#4d8eff]/5 rounded-full blur-2xl" />
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Institutional Memory Records</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold text-white">{mcMetrics.open_work_orders}</span>
                  <span className="text-xs text-slate-400">Decision Records</span>
                </div>
              </div>
              <div className="glass-card rounded-[24px] p-6 shadow-lg border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff8f8f]/5 rounded-full blur-2xl" />
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Active Procedural / Knowledge Gaps</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className={`text-5xl font-semibold ${mcMetrics.warning_assets > 0 ? 'text-[#ff8f8f]' : 'text-slate-300'}`}>{mcMetrics.warning_assets}</span>
                  <span className="text-xs text-slate-400">Needs Attention</span>
                </div>
              </div>
              <div className="glass-card rounded-[24px] p-6 shadow-lg border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#f59e0b]/5 rounded-full blur-2xl" />
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Ingested Semantic Assets</p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold text-slate-100">{mcMetrics.documents}</span>
                  <span className="text-xs text-slate-400">Indexed Assets</span>
                </div>
              </div>
            </div>

            {/* Proactive Action Plan List */}
            <div className="glass-card rounded-[28px] p-6 border-white/5">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                <Sparkles className="text-[#4d8eff] h-6 w-6" />
                <div>
                  <h2 className="text-xl font-semibold text-white">AI-Synthesized Decision Protocols</h2>
                  <p className="text-xs text-slate-400">Decision protocols synthesized from telemetry, SOPs, compliance context, and institutional memory.</p>
                </div>
              </div>

              {actionStatus && (
                <div className="mb-4 rounded-xl border border-[#4edea3]/20 bg-[#4edea3]/10 px-4 py-3 text-sm text-[#bdf7de]">
                  {actionStatus}
                </div>
              )}

              {proactiveTasks.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-[#4edea3] opacity-60 mb-3" />
                  <p>No active anomalies. Plant is operating smoothly within specifications.</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {proactiveTasks.map((task) => (
                    <div key={task.id} className="rounded-2xl border border-white/5 bg-[#0f172a]/50 p-6 flex flex-col md:flex-row md:items-start justify-between gap-6 transition hover:border-white/15">
                      <div className="space-y-3 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="rounded-md bg-[#ff8f8f]/10 px-2 py-1 text-xs font-semibold text-[#ff8f8f] uppercase tracking-wider">
                            {task.equipment_tag}
                          </span>
                          <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-400">
                            Confidence: {Math.round(task.confidence * 100)}%
                          </span>
                          <span className="text-xs text-slate-500">
                            Est. Downtime Risk: {task.impact_hours} hrs
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-white">{task.title}</h3>
                        <p className="text-sm text-slate-300 bg-slate-950/40 p-3 rounded-xl border border-white/5 leading-relaxed">
                          <strong className="text-slate-400 block text-xs uppercase tracking-wider mb-1">Recommendation</strong>
                          {task.recommendation}
                        </p>
                        <div className="text-xs text-slate-400">
                          <strong>Trigger Root Cause:</strong> {task.root_cause}
                        </div>
                        <div className="rounded-xl border border-white/5 bg-slate-950/40 p-3 text-xs text-slate-300">
                          <div className="font-semibold uppercase tracking-wider text-slate-400 mb-2">Reasoning Chain</div>
                          <ul className="space-y-1">
                            {(task.reasoning_timeline || []).map((step: string, stepIdx: number) => (
                              <li key={stepIdx} className="flex gap-2">
                                <span className="text-[#4d8eff]">•</span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        {(task.knowledge_path || task.evidence || []).length > 0 && (
                          <div className="rounded-xl border border-white/5 bg-slate-950/40 p-3 text-xs text-slate-300">
                            <div className="font-semibold uppercase tracking-wider text-slate-400 mb-2">Knowledge Path</div>
                            <ul className="space-y-1">
                              {(task.knowledge_path || task.evidence || []).slice(0, 3).map((entry: any, entryIdx: number) => (
                                <li key={entryIdx} className="flex flex-col gap-0.5">
                                  <span className="text-[#adc6ff]">{entry.source || entry.title || 'Knowledge Source'} · {entry.category || 'Reference'} · score {Math.round((entry.score || 0) * 100)}%</span>
                                  <span className="text-slate-400">{entry.snippet || entry.text || entry.recommendation || 'Cross-referenced source'}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex md:flex-col gap-2 justify-end">
                        <button
                          onClick={() => handleApproveProactive(task.id)}
                          className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-[#4edea3] hover:bg-[#68ebb7] px-4 py-3 text-xs font-semibold text-[#002113] transition"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Approve & Commit Protocol
                        </button>
                        <button
                          onClick={() => handleRejectProactive(task.id)}
                          className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-3 text-xs font-semibold text-slate-300 transition"
                        >
                          <X className="h-4 w-4" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case 'Cognitive Asset Intelligence':
        return (
          <div className="space-y-6">
            {/* Control Strip */}
            <div className="glass-card rounded-[24px] p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-white/5">
              <div>
                <label className="text-xs uppercase tracking-wider text-slate-400 block mb-2 font-medium">Select Operational Asset</label>
                <select
                  value={selectedAsset}
                  onChange={(e) => setSelectedAsset(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0f172a]/90 text-slate-200 px-4 py-3 text-sm focus:border-[#4d8eff]/50 outline-none w-64"
                >
                  <option value="Pump-P-102">Centrifugal Pump P-102</option>
                  <option value="Motor-M-102">Three-Phase Motor M-102</option>
                  <option value="Valve-V-201">Control Valve V-201</option>
                </select>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block uppercase tracking-wider mb-2 font-medium">Telemetry Status</span>
                <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider ${
                  selectedAsset === 'Pump-P-102' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}>
                  <span className={`h-2.5 w-2.5 rounded-full animate-pulse ${selectedAsset === 'Pump-P-102' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  {selectedAsset === 'Pump-P-102' ? 'Vibration Warning' : 'Nominal'}
                </span>
              </div>
            </div>

            {/* Lockout & Start Attempt Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* LOTO Lock Panel */}
              <div className="lg:col-span-7 glass-card rounded-[28px] p-6 border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                    <Lock className="text-amber-500 h-6 w-6" />
                    <div>
                      <h2 className="text-xl font-semibold text-white">Safety Procedural Compliance Enforcer</h2>
                      <p className="text-xs text-slate-400">LOTO enforcement aligned to OISD-STD-115 Section 5 and SOP-12 before any mechanical intervention.</p>
                    </div>
                  </div>

                  {lotoStatus && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0f172a]/60 p-5 rounded-2xl border border-white/5 mb-6">
                      <div className="space-y-3">
                        <div>
                          <span className="text-xs uppercase text-slate-500 block">LOTO Condition</span>
                          <span className={`inline-flex items-center gap-2 mt-1 px-3 py-1 rounded-md text-sm font-semibold uppercase tracking-wider ${
                            lotoStatus.status === 'Locked' 
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            {lotoStatus.status === 'Locked' ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                            {lotoStatus.status === 'Locked' ? 'LOCKED OUT' : 'RELEASED (SAFE)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-xs uppercase text-slate-500 block">Assigned Technician</span>
                          <span className="text-sm font-semibold text-slate-200 mt-1 block">{lotoStatus.technician}</span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <span className="text-xs uppercase text-slate-500 block">Last Modification Date</span>
                          <span className="text-sm text-slate-300 mt-1 block">{lotoStatus.updated_at}</span>
                        </div>
                        <div>
                          <span className="text-xs uppercase text-slate-500 block">Isolation Comments</span>
                          <span className="text-sm text-slate-300 mt-1 block leading-relaxed italic">"{lotoStatus.notes}"</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LOTO Modifiers Form */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Update Isolation Status</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Technician Username</label>
                        <input
                          type="text"
                          value={lotoTech}
                          onChange={(e) => setLotoTech(e.target.value)}
                          placeholder="Technician Username"
                          className="w-full rounded-xl border border-white/10 bg-[#0b0f19] px-4 py-2.5 text-sm text-slate-200 outline-none focus:border-[#4d8eff]/50"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Authorization Details</label>
                        <input
                          type="text"
                          value={lotoNotes}
                          onChange={(e) => setLotoNotes(e.target.value)}
                          placeholder="e.g. Electrical coupling replacement"
                          className="w-full rounded-xl border border-white/10 bg-[#0b0f19] px-4 py-2.5 text-sm text-slate-200 outline-none focus:border-[#4d8eff]/50"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 mt-6 pt-4 border-t border-white/10">
                  <button
                    onClick={() => handleUpdateLockout('Locked')}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/35 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition"
                  >
                    <Lock className="h-4 w-4" /> Engage Lockout
                  </button>
                  <button
                    onClick={() => handleUpdateLockout('Released')}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/35 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition"
                  >
                    <Unlock className="h-4 w-4" /> Release Lockout
                  </button>
                </div>
              </div>

              {/* Start Enforcer Testing */}
              <div className="lg:col-span-5 glass-card rounded-[28px] p-6 border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                    <Play className="text-[#4edea3] h-6 w-6" />
                    <div>
                      <h2 className="text-xl font-semibold text-white">Startup Enforcer Test</h2>
                      <p className="text-xs text-slate-400">Test physical machine activation to verify that startup is blocked when locked.</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed mb-6">
                    Safety regulations require software enforcers to prevent starting the asset if LOTO locks are attached. Triggering this test logs an audit log and alerts field responders.
                  </p>

                  <button
                    onClick={handleAttemptStart}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4d8eff] hover:bg-[#6fa8ff] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#00285d] transition shadow-lg"
                  >
                    <Play className="h-4 w-4" /> Attempt Asset Startup
                  </button>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <span className="text-xs uppercase text-slate-500 block mb-2">Startup Response Log</span>
                  {attemptStartResult ? (
                    <div className={`p-4 rounded-xl border ${
                      attemptStartResult.allowed 
                        ? 'bg-emerald-500/5 border-emerald-500/25 text-emerald-400'
                        : 'bg-rose-500/5 border-rose-500/25 text-rose-400'
                    }`}>
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        {attemptStartResult.allowed ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                        {attemptStartResult.allowed ? 'STARTUP PERMITTED' : 'STARTUP BLOCKED'}
                      </div>
                      <p className="mt-2 text-xs text-slate-300 leading-relaxed">{attemptStartResult.message}</p>
                      {attemptStartResult.notification && (
                        <p className="mt-2 text-[10px] opacity-75 italic font-mono">{attemptStartResult.notification}</p>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-white/5 bg-slate-950/40 text-center text-xs text-slate-500 font-mono">
                      Awaiting startup test execution...
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RCA Panel */}
            <div className="glass-card rounded-[28px] p-6 border-white/5">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                <AlertTriangle className="text-[#f59e0b] h-6 w-6" />
                <div>
                  <h2 className="text-xl font-semibold text-white">Knowledge Synthesis & RCA Engine</h2>
                  <p className="text-xs text-slate-400">Diagnose anomalies by cross-referencing manuals, logs, and compliance directives.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 block mb-2 font-medium">Anomalous Symptom Description</label>
                    <input
                      type="text"
                      value={rcaSymptom}
                      onChange={(e) => setRcaSymptom(e.target.value)}
                      placeholder="e.g. Excessive noise and casing vibration"
                      className="w-full rounded-xl border border-white/10 bg-[#0b0f19] px-4 py-3 text-sm text-slate-200 outline-none focus:border-[#4d8eff]/50"
                    />
                  </div>

                  <div>
                    <span className="text-xs text-slate-400 block mb-2 font-medium">Quick Symptoms Selectors</span>
                    <div className="flex flex-wrap gap-2">
                      {[
                        'High vibration telemetry levels',
                        'Mechanical seal gland fluid leakage',
                        'High bearing race temperature limit breach',
                        'Motor phase current overload spike'
                      ].map((sym) => (
                        <button
                          key={sym}
                          onClick={() => setRcaSymptom(sym)}
                          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/10"
                        >
                          {sym}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleRunRca}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] px-4 py-3 text-xs font-semibold text-[#3b1c00] transition"
                  >
                    Generate Knowledge Synthesis Report
                  </button>
                </div>

                <div className="lg:col-span-7 border-t lg:border-t-0 lg:border-l border-white/10 pt-6 lg:pt-0 lg:pl-6">
                  {rcaResult ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase tracking-wider text-slate-400">RCA Diagnostic Output</span>
                        <span className="text-xs text-slate-500 font-mono">Timestamp: {rcaResult.timestamp}</span>
                      </div>
                      
                      {rcaResult.reasoning_chain && rcaResult.reasoning_chain.length > 0 && (
                        <div className="rounded-xl border border-white/5 bg-slate-950/40 p-3 text-xs text-slate-300">
                          <div className="font-semibold uppercase tracking-wider text-slate-400 mb-2">Reasoning Chain</div>
                          <ul className="space-y-1">
                            {rcaResult.reasoning_chain.map((step: string, idx: number) => (
                              <li key={idx} className="flex gap-2"><span className="text-[#f59e0b]">•</span><span>{step}</span></li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {rcaResult.knowledge_path && rcaResult.knowledge_path.length > 0 && (
                        <div className="rounded-xl border border-white/5 bg-slate-950/40 p-3 text-xs text-slate-300">
                          <div className="font-semibold uppercase tracking-wider text-slate-400 mb-2">Knowledge Path</div>
                          <ul className="space-y-2">
                            {rcaResult.knowledge_path.map((entry: any, idx: number) => (
                              <li key={idx} className="border-l-2 border-[#4d8eff] pl-2">
                                <div className="text-[#adc6ff]">{entry.source} · {entry.category} · score {Math.round((entry.score || 0) * 100)}%</div>
                                <div className="text-slate-400 mt-0.5">{entry.snippet}</div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Fault Tree */}
                      <div>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Fault Tree Node Probability</span>
                        <div className="space-y-2">
                          {rcaResult.fault_tree.map((node: any) => (
                            <div key={node.id} className="flex items-center gap-4 bg-slate-950/40 p-2.5 rounded-lg border border-white/5">
                              <span className="text-xs font-semibold font-mono text-[#f59e0b] w-12">{node.id}</span>
                              <div className="flex-1 text-xs text-slate-300">{node.failure_node}</div>
                              <div className="w-48 bg-slate-900 h-2 rounded-full overflow-hidden">
                                <div className="bg-[#f59e0b] h-full rounded-full" style={{ width: `${node.probability * 100}%` }} />
                              </div>
                              <span className="text-xs font-semibold text-slate-200 w-10 text-right">{Math.round(node.probability * 100)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Suspects */}
                      {rcaResult.suspects && rcaResult.suspects.length > 0 && (
                        <div>
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Suspect Hardware Nodes</span>
                          <ul className="text-xs space-y-1 list-disc list-inside text-slate-300 bg-[#0f172a]/40 p-3 rounded-xl border border-white/5">
                            {rcaResult.suspects.map((sus: string, idx: number) => (
                              <li key={idx} className="leading-relaxed">{sus}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Safety Warning */}
                      {rcaResult.safety_warnings && rcaResult.safety_warnings.length > 0 && (
                        <div className="p-3 bg-rose-500/5 border border-rose-500/20 text-rose-400 rounded-xl text-xs space-y-1">
                          <span className="font-semibold block uppercase tracking-wider">Critical Safety Instruction:</span>
                          {rcaResult.safety_warnings.map((warn: string, idx: number) => (
                            <div key={idx} className="flex items-start gap-2">
                              <span>•</span>
                              <span className="leading-relaxed">{warn}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Recommendations */}
                      {rcaResult.recommendations && rcaResult.recommendations.length > 0 && (
                        <div>
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Repair Recommendations</span>
                          <div className="space-y-2">
                            {rcaResult.recommendations.map((rec: string, idx: number) => (
                              <div key={idx} className="flex justify-between items-center bg-slate-950/40 p-3 rounded-lg border border-white/5 text-xs text-slate-300">
                                <span className="leading-relaxed">{rec}</span>
                                <button
                                  onClick={() => handleQuickLogWorkOrder(rec)}
                                  className="ml-4 flex-shrink-0 bg-[#4d8eff]/10 hover:bg-[#4d8eff]/20 text-[#adc6ff] font-semibold px-3 py-1.5 rounded-lg border border-[#4d8eff]/25 transition"
                                >
                                  Log WO
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                      <HelpCircle className="h-12 w-12 opacity-40 mb-3" />
                      <p className="text-sm">Please select or type a symptom and trigger diagnostic report to see the root cause analysis tree.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'Operational Memory':
        return (
          <div className="space-y-6">
            {/* Split layout: Upload and list */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Document upload card */}
              <div className="lg:col-span-4 glass-card rounded-[28px] p-6 border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                    <Upload className="text-[#4d8eff] h-6 w-6" />
                    <div>
                      <h2 className="text-xl font-semibold text-white">Add to Knowledge Base</h2>
                      <p className="text-xs text-slate-400">Ingest operational documents (PDF/Text) into local RAG vector space.</p>
                    </div>
                  </div>

                  <form onSubmit={handleUploadDocument} className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 block mb-2 font-medium">Folder Directory Category</label>
                      <select
                        value={uploadCategory}
                        onChange={(e) => setUploadCategory(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#0f172a]/95 text-slate-200 px-4 py-3 text-sm focus:border-[#4d8eff]/50 outline-none"
                      >
                        <option value="SOPs">SOPs</option>
                        <option value="Regulations">Regulations</option>
                        <option value="OEM Manuals">OEM Manuals</option>
                        <option value="Maintenance History">Maintenance History</option>
                        <option value="Incident Reports">Incident Reports</option>
                        <option value="Engineering Drawings">Engineering Drawings</option>
                        <option value="Expert Knowledge">Expert Knowledge</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-2 font-medium">Select File</label>
                      <input
                        id="kb-file-input"
                        type="file"
                        accept=".pdf,.txt,.csv,.xlsx,.xls"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            setUploadFile(e.target.files[0]);
                          }
                        }}
                        className="w-full rounded-xl border border-white/10 bg-[#0b0f19] text-xs text-slate-400 px-4 py-3 cursor-pointer file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#4d8eff]/10 file:text-[#adc6ff] hover:file:bg-[#4d8eff]/20"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4d8eff] hover:bg-[#6fa8ff] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#00285d] transition shadow-lg mt-2"
                    >
                      <Upload className="h-4 w-4" /> Ingest & Index Document
                    </button>
                  </form>
                </div>

                {uploadStatus && (
                  <div className="mt-6 p-4 rounded-xl bg-slate-900/60 border border-white/5 text-xs text-slate-300 leading-relaxed font-mono">
                    {uploadStatus}
                  </div>
                )}
              </div>

              {/* Ingested Documents List */}
              <div className="lg:col-span-8 glass-card rounded-[28px] p-6 border-white/5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <BookOpen className="text-[#4d8eff] h-6 w-6" />
                    <div>
                      <h2 className="text-xl font-semibold text-white">Ingested Document Repository</h2>
                      <p className="text-xs text-slate-400">List of manuals and procedures searchable by the local RAG engine.</p>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Filter documents..."
                      value={kbSearchQuery}
                      onChange={(e) => setKbSearchQuery(e.target.value)}
                      className="rounded-xl border border-white/10 bg-[#0f172a] pl-9 pr-4 py-2 text-xs text-slate-200 outline-none focus:border-[#4d8eff]/40 w-48"
                    />
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Filename</th>
                        <th className="py-3 px-4">Folder Category</th>
                        <th className="py-3 px-4 text-right">Size</th>
                        <th className="py-3 px-4 text-center">Chunks</th>
                        <th className="py-3 px-4 text-center">Ingest Status</th>
                        <th className="py-3 px-4">Upload Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300">
                      {documents
                        .filter(doc => doc.title.toLowerCase().includes(kbSearchQuery.toLowerCase()))
                        .map((doc) => (
                          <tr key={doc.id} className="hover:bg-white/5 transition">
                            <td className="py-3 px-4 font-semibold text-slate-200 flex items-center gap-2">
                              <FileText className="h-4 w-4 text-[#adc6ff] shrink-0" />
                              {doc.title}
                            </td>
                            <td className="py-3 px-4">
                              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] tracking-wide text-slate-300">
                                {doc.category}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono">
                              {(doc.file_size / 1024).toFixed(1)} KB
                            </td>
                            <td className="py-3 px-4 text-center font-mono text-[#adc6ff]">
                              {doc.chunk_count}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                doc.status === 'Indexed' 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                  : doc.status === 'Processing'
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              }`}>
                                {doc.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-400">{doc.upload_date}</td>
                          </tr>
                        ))}
                      {documents.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-500">
                            No documents ingested in the knowledge base.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Knowledge Graph':
        return (
          <div className="glass-card rounded-[28px] p-6 border-white/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <Layers className="text-[#4d8eff] h-6 w-6" />
                <div>
                  <h2 className="text-xl font-semibold text-white">Semantic Knowledge Relations Explorer</h2>
                  <p className="text-xs text-slate-400">Linked relationships between plant assets, documents, categories, and maintenance records.</p>
                </div>
              </div>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Filter connections..."
                  value={graphSearch}
                  onChange={(e) => setGraphSearch(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0f172a] pl-9 pr-4 py-2 text-xs text-slate-200 outline-none focus:border-[#4d8eff]/40 w-48"
                />
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Standalone list of connections */}
              <div className="lg:col-span-12 space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Source Entity</th>
                        <th className="py-3 px-4 text-center">Relationship Type</th>
                        <th className="py-3 px-4">Target Entity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300 font-mono">
                      {graphData.edges
                        .filter(edge => 
                          edge.source.toLowerCase().includes(graphSearch.toLowerCase()) || 
                          edge.target.toLowerCase().includes(graphSearch.toLowerCase()) ||
                          edge.type.toLowerCase().includes(graphSearch.toLowerCase())
                        )
                        .map((edge, idx) => (
                          <tr key={idx} className="hover:bg-white/5 transition">
                            <td className="py-3 px-4 font-semibold text-slate-200">
                              <span className="inline-block rounded px-2 py-0.5 text-[10px] bg-slate-800 text-[#adc6ff] mr-2">
                                {graphData.nodes.find(n => n.id === edge.source)?.label || 'Node'}
                              </span>
                              {edge.source}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="inline-flex items-center gap-1 bg-[#4d8eff]/10 text-[#adc6ff] px-2 py-1 rounded-full text-[10px] font-bold border border-[#4d8eff]/20">
                                <ChevronRight className="h-3 w-3" />
                                {edge.type}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-200">
                              <span className="inline-block rounded px-2 py-0.5 text-[10px] bg-slate-800 text-[#4edea3] mr-2">
                                {graphData.nodes.find(n => n.id === edge.target)?.label || 'Node'}
                              </span>
                              {edge.target}
                            </td>
                          </tr>
                        ))}
                      {graphData.edges.length === 0 && (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-slate-500">
                            No active knowledge link associations logged in the system.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Maintenance':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form to log work orders */}
              <div className="lg:col-span-4 glass-card rounded-[28px] p-6 border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                    <ListChecks className="text-[#4d8eff] h-6 w-6" />
                    <div>
                      <h2 className="text-xl font-semibold text-white">Log Work Order</h2>
                      <p className="text-xs text-slate-400">Manually issue maintenance work orders for field engineering crews.</p>
                    </div>
                  </div>

                  <form onSubmit={handleCreateWorkOrder} className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 block mb-2 font-medium">Equipment Asset Tag</label>
                      <select
                        value={newWoAsset}
                        onChange={(e) => setNewWoAsset(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#0f172a]/95 text-slate-200 px-4 py-3 text-sm focus:border-[#4d8eff]/50 outline-none"
                      >
                        <option value="Pump-P-102">Pump-P-102</option>
                        <option value="Motor-M-102">Motor-M-102</option>
                        <option value="Valve-V-201">Valve-V-201</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 block mb-2 font-medium">Work Description & Scope</label>
                      <textarea
                        value={newWoDesc}
                        onChange={(e) => setNewWoDesc(e.target.value)}
                        placeholder="Detail mechanical symptoms, LOTO isolation requirement, and repair steps."
                        rows={4}
                        className="w-full rounded-xl border border-white/10 bg-[#0b0f19] px-4 py-3 text-sm text-slate-200 outline-none focus:border-[#4d8eff]/50 resize-none"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-slate-400 block mb-2 font-medium">Priority Level</label>
                        <select
                          value={newWoPriority}
                          onChange={(e) => setNewWoPriority(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-[#0f172a] text-slate-200 px-3 py-2.5 text-xs outline-none"
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 block mb-2 font-medium">Assigned Engineer</label>
                        <input
                          type="text"
                          value={newWoEngineer}
                          onChange={(e) => setNewWoEngineer(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-[#0b0f19] px-3 py-2.5 text-xs text-slate-200 outline-none focus:border-[#4d8eff]/50"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4d8eff] hover:bg-[#6fa8ff] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#00285d] transition shadow-lg mt-2"
                    >
                      Log Maintenance Task
                    </button>
                  </form>
                </div>
              </div>

              {/* Work Order Lists */}
              <div className="lg:col-span-8 glass-card rounded-[28px] p-6 border-white/5">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
                  <ListChecks className="text-[#4d8eff] h-6 w-6" />
                  <div>
                    <h2 className="text-xl font-semibold text-white">Active Work Order logs</h2>
                    <p className="text-xs text-slate-400">List of maintenance work orders logged for plant assets.</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Work Order ID</th>
                        <th className="py-3 px-4">Asset Tag</th>
                        <th className="py-3 px-4">Description</th>
                        <th className="py-3 px-4 text-center">Priority</th>
                        <th className="py-3 px-4">Engineer</th>
                        <th className="py-3 px-4 text-center">Task Status</th>
                        <th className="py-3 px-4">Created Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300">
                      {workOrders.map((wo) => (
                        <tr key={wo.id} className="hover:bg-white/5 transition">
                          <td className="py-3 px-4 font-semibold text-slate-200 font-mono">
                            {wo.id}
                          </td>
                          <td className="py-3 px-4">
                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] tracking-wide text-slate-300">
                              {wo.equipment_tag}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-xs truncate" title={wo.description}>
                            {wo.description}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              wo.priority === 'High' 
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                                : wo.priority === 'Medium'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-slate-800 text-slate-400'
                            }`}>
                              {wo.priority}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-300">{wo.assigned_engineer}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              wo.status === 'Completed' 
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}>
                              {wo.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400 font-mono">{wo.created_at}</td>
                        </tr>
                      ))}
                      {workOrders.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-500">
                            No work orders found in the database.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Compliance Sentinel':
        return (
          <div className="glass-card rounded-[28px] p-6 border-white/5">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-6">
              <ShieldCheck className="text-[#00a572] h-6 w-6" />
              <div>
                <h2 className="text-xl font-semibold text-white">Quality & Regulatory Compliance Sentinel</h2>
                <p className="text-xs text-slate-400">Validating plant maintenance checklists against statutory standards.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Id</th>
                    <th className="py-3 px-4">Statutory Regulation</th>
                    <th className="py-3 px-4">Associated Plant SOP</th>
                    <th className="py-3 px-4 text-center">Inspection status</th>
                    <th className="py-3 px-4">Compliance Evidence Notes</th>
                    <th className="py-3 px-4">Audit Checked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {complianceItems.map((item) => (
                    <tr key={item.id} className="hover:bg-white/5 transition">
                      <td className="py-3 px-4 font-mono text-slate-500 text-center w-8">{item.id}</td>
                      <td className="py-3 px-4 font-semibold text-slate-200 leading-relaxed">
                        {item.regulation}
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded bg-slate-800 px-2.5 py-1 text-[11px] text-[#adc6ff] shrink-0 font-medium font-mono">
                          {item.sop_mapped}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          item.status === 'Compliant' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : item.status === 'Warning'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-sm leading-relaxed text-slate-300">{item.evidence}</td>
                      <td className="py-3 px-4 text-slate-400 font-mono">{item.last_checked}</td>
                    </tr>
                  ))}
                  {complianceItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No compliance matrices mapped in database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0b0f19] text-[#dce2f7] selection:bg-[#4d8eff]/30 selection:text-[#00285d]">
      {/* Dynamic gradients overlay */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(77,142,255,0.18),transparent_24%),radial-gradient(circle_at_80%_35%,_rgba(78,222,163,0.12),transparent_18%)]" />
      
      <div className="relative z-10 flex flex-col min-h-screen">
        
        {/* Sticky Header */}
        <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0b0f19]/95 backdrop-blur-lg">
          <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-6 px-6 py-4 xl:px-10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setMobileNavOpen((open) => !open)}
                className="lg:hidden rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:text-[#adc6ff]"
                aria-label="Toggle navigation menu"
              >
                {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <div className="text-lg font-semibold tracking-[0.12em] text-[#adc6ff]">Industrial Brain</div>
              <nav className="hidden gap-6 lg:flex">
                {topLinks.map((link) => (
                  <button
                    key={link}
                    onClick={() => setActiveTopLink(link)}
                    className={`text-sm font-medium uppercase tracking-[0.18em] transition ${
                      activeTopLink === link ? 'text-[#adc6ff]' : 'text-slate-400 hover:text-[#adc6ff]'
                    }`}
                  >
                    {link}
                  </button>
                ))}
              </nav>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={fetchAllData}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:text-[#adc6ff] flex items-center gap-2"
                title={`Last refreshed: ${lastRefreshed}`}
              >
                <RefreshCw className="h-4 w-4" />
                <span className="text-xs hidden md:inline font-mono">Sync</span>
              </button>
              <div className="h-4 w-px bg-white/10 hidden md:block" />
              <div className="items-center gap-2 text-slate-300 hidden md:flex">
                <UserCircle className="h-5 w-5 text-slate-400" />
                <span className="text-xs font-semibold">Duty Engineer</span>
              </div>
            </div>
          </div>

          {/* Mobile Navigation Drawer */}
          {mobileNavOpen && (
            <div className="lg:hidden border-t border-white/10 bg-[#0b0f19] px-6 py-4">
              <nav className="space-y-4">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Main Modules</p>
                {sideLinks.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      setActiveSidebar(item.label);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${
                      activeSidebar === item.label
                        ? 'bg-[#4d8eff]/10 text-[#adc6ff] border border-[#4d8eff]/20'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                ))}
                
                <div className="border-t border-white/10 my-4 pt-4" />
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Navigation Modes</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {topLinks.map((link) => (
                    <button
                      key={link}
                      onClick={() => {
                        setActiveTopLink(link);
                        setMobileNavOpen(false);
                      }}
                      className={`rounded-full border border-white/10 px-3 py-1.5 text-[10px] uppercase tracking-wider transition ${
                        activeTopLink === link ? 'bg-[#4d8eff]/20 text-[#adc6ff]' : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {link}
                    </button>
                  ))}
                </div>
              </nav>
            </div>
          )}
        </header>

        {/* Dashboard Frame Grid */}
        <div className="mx-auto grid max-w-[1560px] gap-6 px-4 py-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:px-10 flex-1 w-full">
          
          {/* Desktop Sidebar Panel */}
          <aside className="hidden lg:flex flex-col gap-5 rounded-[28px] border border-white/10 bg-[#111827]/80 p-5 shadow-[0_0_80px_rgba(0,0,0,0.16)] h-fit sticky top-24">
            <div className="flex gap-3 rounded-3xl border border-white/10 bg-[#0f172a]/80 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00a572] text-[#002113]">
                <Layers className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Industrial AI</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">Command Center</p>
              </div>
            </div>
            
            <nav className="space-y-2">
              {sideLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={() => setActiveSidebar(item.label)}
                    className={`flex w-full items-center gap-3 rounded-3xl px-4 py-3 text-left text-sm font-medium transition ${
                      activeSidebar === item.label
                        ? 'bg-[#4d8eff]/10 text-[#adc6ff] shadow-[inset_0_0_0_1px_rgba(77,142,255,0.25)]'
                        : 'text-slate-300 hover:bg-white/5 hover:text-[#adc6ff]'
                    }`}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/5 text-[#adc6ff]">
                      <Icon className="h-5 w-5" />
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </nav>
            
            <div className="mt-auto space-y-3 border-t border-white/10 pt-4 text-xs text-slate-400">
              <div className="px-4">Refreshed: {lastRefreshed}</div>
            </div>
          </aside>

          {/* Main Dashboard Panel Split */}
          <main className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            
            {/* View Specific Operations Area */}
            <div className="xl:col-span-8 space-y-6">
              
              {/* Header Context Bar */}
              <div className="rounded-[28px] border border-white/10 bg-[#111827]/80 p-6 shadow-[0_0_60px_rgba(0,0,0,0.14)]">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[0.22em] text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#4d8eff]/10 px-3 py-1 text-[#adc6ff]">Connected Live</span>
                    <span>Facility: Sector A-1 (Main Process Area)</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">Mode: Local fallback SQLite stack</span>
                </div>
                <h1 className="max-w-3xl text-3xl font-semibold tracking-[-0.04em] text-white mt-4">{activeSidebar} Dashboard</h1>
              </div>

              {renderMainContent()}
            </div>

            {/* AI Asset Copilot panel on Right Sidebar */}
            <div className="xl:col-span-4 space-y-6">
              <section className="glass-card rounded-[28px] border border-white/10 bg-[#111827]/85 p-6 shadow-lg">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-4">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4d8eff]/10 text-[#4d8eff]">
                    <Sparkles className="h-5 w-5 animate-pulse" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-white">Asset Copilot RAG</h2>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#adc5ff] font-semibold">Cognitive Retrieval</p>
                  </div>
                </div>

                {/* Messages view list */}
                <div className="h-[360px] overflow-y-auto space-y-4 pr-1 mb-4 scrollbar-thin">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`space-y-2 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                      <div className={`inline-block rounded-2xl p-4 text-xs max-w-[90%] leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-[#4d8eff]/20 text-[#adc6ff] rounded-tr-none' 
                          : 'bg-[#0f172a]/95 text-slate-200 rounded-tl-none border border-white/5'
                      }`}>
                        {msg.content}
                        
                        {msg.confidence !== undefined && msg.role === 'assistant' && (
                          <div className="mt-3 flex items-center justify-between gap-4 text-[10px] text-slate-400 border-t border-white/5 pt-2">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#4d8eff]/15 text-[10px] font-semibold text-[#adc6ff]">
                                {Math.round(msg.confidence * 100)}%
                              </div>
                              <span>Confidence</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span>Was this helpful?</span>
                              <button 
                                onClick={() => handleChatFeedback(msg.original_query || 'Default Query', msg.content, 1)}
                                className="hover:text-[#4edea3] transition"
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                              </button>
                              <button 
                                onClick={() => handleChatFeedback(msg.original_query || 'Default Query', msg.content, -1)}
                                className="hover:text-rose-400 transition"
                              >
                                <ThumbsDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {msg.reasoning_chain && msg.reasoning_chain.length > 0 && (
                        <div className="text-left bg-slate-950/30 p-3 rounded-xl border border-white/5 space-y-2 mt-1">
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Reasoning Chain</span>
                          {msg.reasoning_chain.map((step: string, sidx: number) => (
                            <div key={sidx} className="text-[10px] text-slate-300 leading-normal border-l-2 border-[#4d8eff] pl-2 py-0.5">
                              {step}
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.knowledge_path && msg.knowledge_path.length > 0 && (
                        <div className="text-left bg-slate-950/30 p-3 rounded-xl border border-white/5 space-y-2 mt-1">
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Knowledge Path</span>
                          {msg.knowledge_path.map((entry: any, kidx: number) => (
                            <div key={kidx} className="text-[10px] text-slate-300 leading-normal border-l-2 border-[#4edea3] pl-2 py-0.5">
                              <span className="font-semibold text-[#adc6ff]">{entry.source} · {entry.category}</span>
                              <p className="mt-0.5 text-slate-400 italic">{entry.snippet}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Display Citations if available */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="text-left bg-slate-950/30 p-3 rounded-xl border border-white/5 space-y-2 mt-1">
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Source Citations</span>
                          {msg.citations.map((cit: any, cidx: number) => (
                            <div key={cidx} className="text-[10px] text-slate-300 leading-normal border-l-2 border-[#4d8eff] pl-2 py-0.5">
                              <span className="font-semibold text-[#adc6ff]">{cit.source} (Page {cit.page})</span>
                              <p className="mt-0.5 text-slate-400 italic">"{cit.snippet}"</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {chatLoading && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Asset Copilot reasoning...
                    </div>
                  )}
                  {feedbackStatus && (
                    <div className="p-2 rounded bg-emerald-500/5 border border-emerald-500/10 text-[10px] text-emerald-400 text-center font-mono">
                      {feedbackStatus}
                    </div>
                  )}
                </div>

                {/* Input form */}
                <div className="flex gap-2 rounded-2xl bg-[#0f172a]/90 p-2.5 border border-white/5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendChat();
                    }}
                    placeholder="Ask manuals, history, LOTO details..."
                    className="w-full bg-transparent px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500"
                    disabled={chatLoading}
                  />
                  <button
                    onClick={handleSendChat}
                    disabled={chatLoading}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4d8eff] hover:bg-[#6fa8ff] px-4 text-xs font-semibold text-[#00285d] transition shrink-0 disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
              </section>

              {/* Quick reference guide */}
              <section className="glass-card rounded-[28px] p-6 border-white/5 shadow-md">
                <h3 className="text-sm font-semibold text-white mb-3">Duty Reference Guide</h3>
                <div className="space-y-3.5 text-xs text-slate-300">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4.5 w-4.5 text-[#4edea3] shrink-0" />
                    <span>Always verify local Isolation locks before approving a LOTO release permit.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4.5 w-4.5 text-[#4edea3] shrink-0" />
                    <span>LOTO breach startup tests are recorded in the plant Compliance Audit ledger.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4.5 w-4.5 text-[#4edea3] shrink-0" />
                    <span>Standard vibration limits for centrifugal Pumps are 4.5 mm/s RMS (alarm trigger).</span>
                  </div>
                </div>
              </section>
            </div>
          </main>
        </div>

        {/* Global Footer */}
        <footer className="border-t border-white/10 bg-[#0b0f19]/90 px-6 py-4 text-xs text-slate-500 backdrop-blur-lg xl:px-10 mt-auto">
          <div className="mx-auto flex max-w-[1560px] flex-col gap-4 text-center lg:flex-row lg:items-center lg:justify-between">
            <span>AI-Powered Industrial Knowledge Intelligence Platform | AI Status: Operational</span>
            <div className="flex flex-wrap items-center justify-center gap-4 text-slate-400">
              <span>System Health: Healthy</span>
              <span>Backend Connectivity: Connected</span>
              <span className="text-[#4edea3]">Api Port: 8000</span>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}
