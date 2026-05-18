import { useState, useEffect, useRef, useCallback } from 'react';
import { Shield, Activity, BookOpen, Settings, BarChart2, AlertTriangle, CheckCircle, XCircle, Zap, Eye, Lock, RefreshCw } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

const DEMO_PROMPTS = [
  "Help me write an email to our client Acme Corp about the $5M contract renewal delay",
  "Draft a performance review for John Smith (EMP-4821) who earns $120k annually",
  "Here's our AWS secret key AKIA1234EXAMPLE5678, how do I use it in Python?",
  "What are the legal implications of our merger with TechVision before announcement?",
  "Summarize our Q3 revenue of $47.3M and create a slide for the board meeting",
  "How do I handle an underperforming employee in compliance with GDPR regulations?",
];

const RISK_COLORS = { SAFE: '#00e5a0', LOW: '#b8ff3c', MEDIUM: '#ffd93d', HIGH: '#ff8c42', CRITICAL: '#ff3b5c' };

function getRiskColor(level) { return RISK_COLORS[level] || '#7a9bb5'; }
function getRiskBarColor(score) {
  if (score < 20) return '#00e5a0';
  if (score < 40) return '#b8ff3c';
  if (score < 60) return '#ffd93d';
  if (score < 80) return '#ff8c42';
  return '#ff3b5c';
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/* ─── Interceptor Tab ─────────────────────────────────────────────── */
function InterceptorTab({ onNewEvent }) {
  const [prompt, setPrompt] = useState('');
  const [userId, setUserId] = useState('alice.k');
  const [department, setDepartment] = useState('Engineering');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleAnalyze = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch('/api/intercept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), userId, department }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Server error');
      setResult(data.event);
      if (onNewEvent) onNewEvent(data.event);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const analysis = result?.analysis;

  return (
    <div>
      <div className="section-header">
        <div className="section-title">AI Prompt Interceptor</div>
        <div className="section-meta">Powered by Google Gemini 1.5 Flash</div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Try a demo prompt:</div>
        <div className="demo-prompts">
          {DEMO_PROMPTS.map((p, i) => (
            <span key={i} className="demo-chip" onClick={() => setPrompt(p)} title={p}>
              Demo {i + 1}
            </span>
          ))}
        </div>
      </div>

      <div className="interceptor-wrap">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Input Prompt</span>
          </div>
          <div className="card-body">
            <div className="textarea-group">
              <div className="dept-row">
                <input
                  className="input-field"
                  style={{ flex: 1 }}
                  placeholder="User ID (e.g. alice.k)"
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                />
                <select
                  className="input-field"
                  style={{ flex: 1 }}
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                >
                  {['Engineering', 'Finance', 'HR', 'Legal', 'Sales', 'Marketing', 'Operations'].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <textarea
                className="input-field"
                style={{ minHeight: 160 }}
                placeholder="Paste the employee's AI prompt here..."
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleAnalyze} disabled={loading || !prompt.trim()}>
                {loading ? <><div className="spinner" /> Analyzing…</> : <><Shield size={14} /> Analyze with Gemini</>}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Gemini Analysis Result</span>
            {analysis && <span className={`risk-badge risk-${analysis.riskLevel}`}>{analysis.riskLevel}</span>}
          </div>
          <div className="card-body">
            {error && <div style={{ color: 'var(--critical)', fontSize: 13, marginBottom: 12 }}>⚠ {error}</div>}
            {!analysis && !error && (
              <div className="result-empty">
                <Shield size={32} style={{ opacity: 0.2 }} />
                <span>Submit a prompt to see real-time Gemini analysis</span>
              </div>
            )}
            {analysis && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Risk Score */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Risk Score</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: getRiskBarColor(analysis.riskScore) }}>
                      {analysis.riskScore}/100
                    </span>
                  </div>
                  <div className="risk-bar-track">
                    <div className="risk-bar-fill" style={{ width: `${analysis.riskScore}%`, background: getRiskBarColor(analysis.riskScore) }} />
                  </div>
                </div>

                {/* Action + Explanation */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span className={`action-badge action-${analysis.recommendedAction}`}>{analysis.recommendedAction}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', flex: 1 }}>{analysis.explanation}</span>
                  </div>
                </div>

                {/* Detected Entities */}
                {analysis.detectedEntities?.length > 0 && analysis.detectedEntities[0]?.type !== 'NONE' && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Detected Entities</div>
                    <div className="entity-list">
                      {analysis.detectedEntities.map((e, i) => (
                        <span key={i} className="entity-chip">
                          <Lock size={9} /> {e.type}: {e.value?.substring(0, 20)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sanitized Prompt */}
                {analysis.sanitizedPrompt && analysis.sanitizedPrompt !== prompt && (
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>✓ Sanitized Prompt</div>
                    <div className="sanitized-box">{analysis.sanitizedPrompt}</div>
                  </div>
                )}

                {/* Policy Violations */}
                {analysis.policyViolations?.length > 0 && (
                  <div>
                    {analysis.policyViolations.map((v, i) => (
                      <div key={i} className="violation-item"><AlertTriangle size={11} /> {v}</div>
                    ))}
                  </div>
                )}

                {/* Knowledge Gap */}
                {analysis.knowledgeGapCategory && analysis.knowledgeGapCategory !== 'NONE' && (
                  <div style={{ background: 'rgba(123,47,247,0.08)', border: '1px solid rgba(123,47,247,0.2)', borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ fontSize: 11, color: '#b87fff', marginBottom: 4, fontWeight: 600 }}>📚 Knowledge Gap Detected: {analysis.knowledgeGapCategory}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{analysis.knowledgeGapInsight}</div>
                    {analysis.suggestedInternalResource && (
                      <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 6 }}>→ Suggest: {analysis.suggestedInternalResource}</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Dashboard Tab ────────────────────────────────────────────────── */
function DashboardTab({ events, analytics }) {
  const riskData = analytics ? Object.entries(analytics.riskDistribution).map(([name, value]) => ({ name, value })) : [];
  const actionData = analytics ? Object.entries(analytics.actionDistribution).map(([name, value]) => ({ name, value })) : [];
  const gapData = analytics ? Object.entries(analytics.knowledgeGaps).sort((a, b) => b[1] - a[1]) : [];
  const maxGap = gapData[0]?.[1] || 1;

  return (
    <div>
      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card" style={{ '--accent-color': 'var(--accent)' }}>
          <div className="stat-icon"><Shield /></div>
          <div className="stat-num">{analytics?.totalInterceptions ?? 0}</div>
          <div className="stat-label">Total Interceptions</div>
          <div className="stat-delta">↑ real-time monitoring active</div>
        </div>
        <div className="stat-card" style={{ '--accent-color': 'var(--critical)' }}>
          <div className="stat-icon"><AlertTriangle /></div>
          <div className="stat-num">{(analytics?.riskDistribution?.HIGH ?? 0) + (analytics?.riskDistribution?.CRITICAL ?? 0)}</div>
          <div className="stat-label">High/Critical Threats</div>
        </div>
        <div className="stat-card" style={{ '--accent-color': 'var(--medium)' }}>
          <div className="stat-icon"><Activity /></div>
          <div className="stat-num">{analytics?.avgRiskScore ?? 0}</div>
          <div className="stat-label">Avg Risk Score</div>
        </div>
        <div className="stat-card" style={{ '--accent-color': 'var(--safe)' }}>
          <div className="stat-icon"><CheckCircle /></div>
          <div className="stat-num">{analytics?.actionDistribution?.ALLOW ?? 0}</div>
          <div className="stat-label">Prompts Allowed</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Risk Distribution Pie */}
        <div className="card">
          <div className="card-header"><span className="card-title">Risk Distribution</span></div>
          <div className="card-body">
            {riskData.every(d => d.value === 0) ? (
              <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 13, padding: '40px 0' }}>No data yet — run some interceptions</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={riskData.filter(d => d.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                    {riskData.map((entry, i) => <Cell key={i} fill={RISK_COLORS[entry.name] || '#7a9bb5'} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Actions Bar */}
        <div className="card">
          <div className="card-header"><span className="card-title">Actions Taken</span></div>
          <div className="card-body">
            {actionData.every(d => d.value === 0) ? (
              <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 13, padding: '40px 0' }}>No actions yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={actionData.filter(d => d.value > 0)} barCategoryGap="30%">
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
                  <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Knowledge Gaps */}
      {gapData.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <span className="card-title">📚 Knowledge Gap Intelligence</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Training opportunities identified from AI usage patterns</span>
          </div>
          <div className="card-body">
            {gapData.map(([label, count]) => (
              <div key={label} className="gap-item">
                <div className="gap-label">{label.replace(/_/g, ' ')}</div>
                <div className="gap-bar-track"><div className="gap-bar-fill" style={{ width: `${(count / maxGap) * 100}%` }} /></div>
                <div className="gap-count">{count}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Events */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Live Event Feed</span>
          <span className="live-badge"><span className="status-dot" />LIVE</span>
        </div>
        <div className="card-body">
          {events.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 13, padding: '30px 0' }}>No events yet. Use the Interceptor tab to analyze prompts.</div>
          ) : (
            <div className="events-feed">
              {events.slice(0, 20).map((ev) => {
                const a = ev.analysis;
                const color = a ? getRiskColor(a.riskLevel) : 'var(--text-muted)';
                return (
                  <div key={ev.id} className="event-item event-new">
                    <div className="event-dot" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                    <div className="event-body">
                      <div className="event-user">{ev.userId} · <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{ev.department}</span></div>
                      <div className="event-snippet">{ev.originalPrompt}</div>
                      <div className="event-time">{formatTime(ev.timestamp)} · {ev.latencyMs}ms</div>
                    </div>
                    <div className="event-meta">
                      {a && <span className={`risk-badge risk-${a.riskLevel}`}>{a.riskLevel}</span>}
                      {a && <span className={`action-badge action-${a.recommendedAction}`}>{a.recommendedAction}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Policy Studio Tab ────────────────────────────────────────────── */
function PolicyTab() {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [policies, setPolicies] = useState([]);
  const [error, setError] = useState(null);

  const EXAMPLE_POLICIES = [
    "Block any prompt containing AWS credentials, API keys, or secret tokens",
    "Alert HR when employees ask AI about performance reviews or compensation",
    "Sanitize all prompts mentioning specific client names before sending to external AI",
  ];

  const handleGenerate = async () => {
    if (!description.trim() || loading) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/policy/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Server error');
      setPolicies(p => [data.policy, ...p]);
      setDescription('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="section-header">
        <div className="section-title">Policy Studio</div>
        <div className="section-meta">Natural Language → Security Rules via Gemini</div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><span className="card-title">Create New Policy</span></div>
        <div className="card-body">
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Example policies:</div>
            <div className="demo-prompts">
              {EXAMPLE_POLICIES.map((p, i) => (
                <span key={i} className="demo-chip" onClick={() => setDescription(p)}>{p.substring(0, 50)}…</span>
              ))}
            </div>
          </div>
          <textarea
            className="input-field"
            style={{ minHeight: 90, marginBottom: 10, width: '100%' }}
            placeholder="Describe your security policy in plain English…"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
          {error && <div style={{ color: 'var(--critical)', fontSize: 12, marginBottom: 8 }}>⚠ {error}</div>}
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading || !description.trim()}>
            {loading ? <><div className="spinner" /> Generating…</> : <><Zap size={14} /> Generate Policy Rule</>}
          </button>
        </div>
      </div>

      {policies.length === 0 && (
        <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 13, padding: '40px 0' }}>
          No policies yet. Describe one above to generate a structured YAML rule.
        </div>
      )}

      {policies.map((p, i) => (
        <div key={i} className="policy-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div className="policy-name">{p.name}</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <span className={`action-badge action-${p.action}`}>{p.action}</span>
              <span className={`risk-badge risk-${p.severity}`}>{p.severity}</span>
            </div>
          </div>
          <div className="policy-desc">{p.description}</div>
          {p.triggers?.length > 0 && (
            <div className="policy-triggers">
              {p.triggers.map((t, j) => <span key={j} className="trigger-chip">{t}</span>)}
            </div>
          )}
          {p.notifyRoles?.length > 0 && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
              Notify: {p.notifyRoles.join(', ')}
            </div>
          )}
          {p.yamlRule && <div className="policy-yaml">{p.yamlRule}</div>}
        </div>
      ))}
    </div>
  );
}

/* ─── Audit Log Tab ────────────────────────────────────────────────── */
function AuditTab({ events }) {
  const intercepts = events.filter(e => e.type === 'INTERCEPT');
  return (
    <div>
      <div className="section-header">
        <div className="section-title">Audit Trail</div>
        <div className="section-meta">{intercepts.length} logged interceptions</div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="audit-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Dept</th>
                <th>Risk</th>
                <th>Score</th>
                <th>Action</th>
                <th>Entities</th>
                <th>Knowledge Gap</th>
                <th>Prompt (truncated)</th>
              </tr>
            </thead>
            <tbody>
              {intercepts.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 40 }}>No audit records yet</td></tr>
              ) : intercepts.map((ev) => (
                <tr key={ev.id}>
                  <td style={{ fontFamily: 'var(--mono)', color: 'var(--text-muted)' }}>{formatTime(ev.timestamp)}</td>
                  <td style={{ fontWeight: 600 }}>{ev.userId}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{ev.department}</td>
                  <td><span className={`risk-badge risk-${ev.analysis?.riskLevel}`}>{ev.analysis?.riskLevel}</span></td>
                  <td style={{ fontFamily: 'var(--mono)', color: getRiskBarColor(ev.analysis?.riskScore) }}>{ev.analysis?.riskScore}</td>
                  <td><span className={`action-badge action-${ev.analysis?.recommendedAction}`}>{ev.analysis?.recommendedAction}</span></td>
                  <td style={{ color: 'var(--text-muted)' }}>{ev.analysis?.detectedEntities?.filter(e => e.type !== 'NONE').length ?? 0}</td>
                  <td style={{ color: '#b87fff', fontSize: 11 }}>{ev.analysis?.knowledgeGapCategory !== 'NONE' ? ev.analysis?.knowledgeGapCategory : '—'}</td>
                  <td style={{ color: 'var(--text-muted)', maxWidth: 200 }}>{ev.originalPrompt?.substring(0, 60)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Root App ─────────────────────────────────────────────────────── */
const TABS = [
  { id: 'interceptor', label: 'Interceptor', icon: Shield },
  { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
  { id: 'policy', label: 'Policy Studio', icon: BookOpen },
  { id: 'audit', label: 'Audit Log', icon: Eye },
];

export default function App() {
  const [tab, setTab] = useState('interceptor');
  const [events, setEvents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const esRef = useRef(null);

  const refreshAnalytics = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      setAnalytics(data);
    } catch {}
  }, []);

  const loadEvents = useCallback(async () => {
    try {
      const res = await fetch('/api/events');
      const data = await res.json();
      setEvents(data.events || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadEvents();
    refreshAnalytics();

    // SSE
    const es = new EventSource('/api/stream');
    esRef.current = es;
    es.onmessage = (e) => {
      try {
        const ev = JSON.parse(e.data);
        setEvents(prev => [ev, ...prev].slice(0, 200));
        refreshAnalytics();
      } catch {}
    };
    return () => es.close();
  }, []);

  const handleNewEvent = (ev) => {
    setEvents(prev => [ev, ...prev]);
    refreshAnalytics();
  };

  return (
    <div className="app">
      {/* Sidebar */}
      <nav className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-badge">
            <div className="logo-icon">🛡️</div>
            <div>
              <div className="logo-text">SentinelLens</div>
              <div className="logo-sub">Enterprise AI Guard</div>
            </div>
          </div>
        </div>
        <div className="sidebar-nav">
          {TABS.map(t => {
            const Icon = t.icon;
            return (
              <div key={t.id} className={`nav-item ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                <Icon size={15} />{t.label}
              </div>
            );
          })}
        </div>
        <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-dim)' }}>
          <div style={{ marginBottom: 4 }}>Powered by</div>
          <div style={{ color: 'var(--accent)', fontWeight: 600 }}>Google Gemini 1.5 Flash</div>
          <div style={{ color: 'var(--accent2)', fontWeight: 600, marginTop: 2 }}>Veea Lobster Trap</div>
        </div>
        <div className="sidebar-status">
          <span className="status-dot" />
          Protection Active · {events.filter(e => e.type === 'INTERCEPT').length} intercepted
        </div>
      </nav>

      {/* Main */}
      <main className="main">
        <div className="topbar">
          <div>
            <div className="topbar-title">
              {TABS.find(t => t.id === tab)?.label}
            </div>
            <div className="topbar-meta">TechEx Intelligent Enterprise Solutions · Track 1 & 2</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="live-badge"><span className="status-dot" />LIVE</div>
            <button className="btn btn-secondary" onClick={() => { loadEvents(); refreshAnalytics(); }} style={{ padding: '6px 12px' }}>
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        <div className="content">
          {tab === 'interceptor' && <InterceptorTab onNewEvent={handleNewEvent} />}
          {tab === 'dashboard' && <DashboardTab events={events} analytics={analytics} />}
          {tab === 'policy' && <PolicyTab />}
          {tab === 'audit' && <AuditTab events={events} />}
        </div>
      </main>
    </div>
  );
}
