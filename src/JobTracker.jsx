import React, { useState, useEffect, useMemo } from "react";
import { Plus, Briefcase, TrendingUp, Search, Edit3, Trash2, ExternalLink, X, Calendar, Target, Flame, Clock, CheckCircle2, XCircle, Filter, Download, Upload } from "lucide-react";

const STAGES = [
  { key: "applied", label: "Applied", color: "#D4A574", bg: "rgba(212,165,116,0.14)" },
  { key: "screen", label: "Phone Screen", color: "#E8B4A0", bg: "rgba(232,180,160,0.14)" },
  { key: "interview", label: "Interview", color: "#A8B89A", bg: "rgba(168,184,154,0.14)" },
  { key: "final", label: "Final Round", color: "#7FA8B8", bg: "rgba(127,168,184,0.16)" },
  { key: "offer", label: "Offer", color: "#C9A961", bg: "rgba(201,169,97,0.18)" },
  { key: "rejected", label: "Rejected", color: "#8B6B6B", bg: "rgba(139,107,107,0.14)" },
];

const STAGE_MAP = Object.fromEntries(STAGES.map(s => [s.key, s]));

const STORAGE_KEY = "job-tracker:data-v2";

const SAMPLE = [
  { id: "s1", role: "Senior Frontend Engineer", company: "Linear", location: "Remote", link: "https://linear.app/careers", stage: "interview", notes: "Had great convo with hiring manager. Next: technical round.", appliedDate: "2026-04-02", updatedDate: "2026-04-15" },
  { id: "s2", role: "Product Designer", company: "Vercel", location: "San Francisco, CA", link: "https://vercel.com/careers", stage: "applied", notes: "Referred by Sarah. Portfolio submitted.", appliedDate: "2026-04-10", updatedDate: "2026-04-10" },
  { id: "s3", role: "Staff Engineer", company: "Stripe", location: "Remote", link: "https://stripe.com/jobs", stage: "screen", notes: "Recruiter call scheduled Thursday.", appliedDate: "2026-04-05", updatedDate: "2026-04-12" },
  { id: "s4", role: "Engineering Manager", company: "Figma", location: "New York, NY", link: "https://figma.com/careers", stage: "offer", notes: "Offer received. Negotiating.", appliedDate: "2026-03-15", updatedDate: "2026-04-18" },
  { id: "s5", role: "Full Stack Engineer", company: "Notion", location: "Remote", link: "https://notion.so/careers", stage: "rejected", notes: "Not enough backend experience.", appliedDate: "2026-03-20", updatedDate: "2026-04-01" },
  { id: "s6", role: "Senior Backend Engineer", company: "Anthropic", location: "San Francisco, CA", link: "https://anthropic.com/careers", stage: "final", notes: "Final loop next week. Prepping system design.", appliedDate: "2026-03-28", updatedDate: "2026-04-16" },
];

export default function JobTracker() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("applications");
  const [search, setSearch] = useState("");
  const [filterStage, setFilterStage] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setApps(JSON.parse(saved));
      } else {
        setApps(SAMPLE);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE));
      }
    } catch {
      setApps(SAMPLE);
    }
    setLoading(false);
  }, []);

  const save = (next) => {
    setApps(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  };

  const addOrUpdate = (data) => {
    const today = new Date().toISOString().slice(0, 10);
    if (editing) {
      save(apps.map(a => a.id === editing.id ? { ...a, ...data, updatedDate: today } : a));
    } else {
      save([{ ...data, id: Date.now().toString(), appliedDate: today, updatedDate: today }, ...apps]);
    }
    setShowModal(false);
    setEditing(null);
  };

  const remove = (id) => save(apps.filter(a => a.id !== id));

  const filtered = useMemo(() => {
    return apps.filter(a => {
      const q = search.toLowerCase();
      const matchesSearch = !q || a.role.toLowerCase().includes(q) || a.company.toLowerCase().includes(q) || (a.location||"").toLowerCase().includes(q);
      const matchesStage = filterStage === "all" || a.stage === filterStage;
      return matchesSearch && matchesStage;
    });
  }, [apps, search, filterStage]);

  const stageCounts = useMemo(() => {
    const c = {};
    STAGES.forEach(s => c[s.key] = 0);
    apps.forEach(a => { c[a.stage] = (c[a.stage] || 0) + 1; });
    return c;
  }, [apps]);

  const metrics = useMemo(() => {
    const total = apps.length;
    const active = apps.filter(a => !["rejected"].includes(a.stage)).length;
    const interviews = apps.filter(a => ["screen", "interview", "final"].includes(a.stage)).length;
    const offers = stageCounts.offer || 0;
    const rejected = stageCounts.rejected || 0;
    const applied = total;
    const responseRate = applied > 0 ? Math.round(((interviews + offers + rejected) / applied) * 100) : 0;
    const interviewRate = applied > 0 ? Math.round(((interviews + offers) / applied) * 100) : 0;
    const offerRate = applied > 0 ? Math.round((offers / applied) * 100) : 0;

    const now = new Date();
    const week = new Date(now.getTime() - 7*24*60*60*1000);
    const thisWeek = apps.filter(a => new Date(a.appliedDate) >= week).length;

    return { total, active, interviews, offers, rejected, responseRate, interviewRate, offerRate, thisWeek };
  }, [apps, stageCounts]);

  const funnel = useMemo(() => {
    const steps = [
      { key: "applied", label: "Applied", value: apps.length },
      { key: "screen", label: "Phone Screen", value: apps.filter(a => ["screen","interview","final","offer"].includes(a.stage)).length },
      { key: "interview", label: "Interview", value: apps.filter(a => ["interview","final","offer"].includes(a.stage)).length },
      { key: "final", label: "Final Round", value: apps.filter(a => ["final","offer"].includes(a.stage)).length },
      { key: "offer", label: "Offer", value: apps.filter(a => a.stage === "offer").length },
    ];
    const max = Math.max(...steps.map(s => s.value), 1);
    return steps.map(s => ({ ...s, pct: (s.value / max) * 100 }));
  }, [apps]);

  const weeklyActivity = useMemo(() => {
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const end = new Date();
      end.setDate(end.getDate() - i*7);
      const start = new Date(end);
      start.setDate(start.getDate() - 7);
      const count = apps.filter(a => {
        const d = new Date(a.appliedDate);
        return d >= start && d < end;
      }).length;
      weeks.push({ label: `${start.getMonth()+1}/${start.getDate()}`, count });
    }
    return weeks;
  }, [apps]);

  const companyBreakdown = useMemo(() => {
    const m = {};
    apps.forEach(a => { m[a.company] = (m[a.company]||0) + 1; });
    return Object.entries(m).sort((a,b) => b[1]-a[1]).slice(0, 6);
  }, [apps]);

  const dailyActivity = useMemo(() => {
    const days = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    let total = 0;
    let activeDays = 0;
    for (let i = 83; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = apps.filter(a => a.appliedDate === key).length;
      if (count > 0) { total += count; activeDays++; }
      days.push({ date: d, key, count });
    }
    return { days, total, activeDays };
  }, [apps]);

  const sankeyData = useMemo(() => {
    const reachedApplied = apps.length;
    const reachedScreen = apps.filter(a => ["screen","interview","final","offer"].includes(a.stage)).length;
    const reachedInterview = apps.filter(a => ["interview","final","offer"].includes(a.stage)).length;
    const reachedFinal = apps.filter(a => ["final","offer"].includes(a.stage)).length;
    const reachedOffer = apps.filter(a => a.stage === "offer").length;

    const totalRejected = apps.filter(a => a.stage === "rejected").length;
    const atApplied = apps.filter(a => a.stage === "applied").length;

    const nodes = [
      { id: "applied", label: "Applied", x: 0, color: "#D4A574", total: reachedApplied },
      { id: "screen", label: "Phone Screen", x: 1, color: "#E8B4A0", total: reachedScreen },
      { id: "interview", label: "Interview", x: 2, color: "#A8B89A", total: reachedInterview },
      { id: "final", label: "Final Round", x: 3, color: "#7FA8B8", total: reachedFinal },
      { id: "offer", label: "Offer", x: 4, color: "#C9A961", total: reachedOffer },
      { id: "rejected", label: "Rejected", x: 4, color: "#8B6B6B", total: totalRejected + atApplied },
      { id: "in-progress", label: "In Progress", x: 4, color: "#8B8680", total: 0 },
    ];

    const atScreen = apps.filter(a => a.stage === "screen").length;
    const atInterview = apps.filter(a => a.stage === "interview").length;
    const atFinal = apps.filter(a => a.stage === "final").length;

    const inProgressTotal = atApplied + atScreen + atInterview + atFinal;
    nodes.find(n => n.id === "in-progress").total = inProgressTotal;

    const flows = [];

    if (reachedScreen > 0) flows.push({ from: "applied", to: "screen", value: reachedScreen });
    if (atApplied > 0) flows.push({ from: "applied", to: "in-progress", value: atApplied, stage: "applied" });
    const appliedDropoff = reachedApplied - reachedScreen - atApplied;
    if (appliedDropoff > 0) flows.push({ from: "applied", to: "rejected", value: appliedDropoff });

    if (reachedInterview > 0) flows.push({ from: "screen", to: "interview", value: reachedInterview });
    if (atScreen > 0) flows.push({ from: "screen", to: "in-progress", value: atScreen, stage: "screen" });

    if (reachedFinal > 0) flows.push({ from: "interview", to: "final", value: reachedFinal });
    if (atInterview > 0) flows.push({ from: "interview", to: "in-progress", value: atInterview, stage: "interview" });

    if (reachedOffer > 0) flows.push({ from: "final", to: "offer", value: reachedOffer });
    if (atFinal > 0) flows.push({ from: "final", to: "in-progress", value: atFinal, stage: "final" });

    return { nodes, flows };
  }, [apps]);

  if (loading) {
    return <div style={{ minHeight: "100vh", background: "#0F0E0C", display: "flex", alignItems: "center", justifyContent: "center", color: "#8B8680", fontFamily: "'JetBrains Mono', monospace" }}>loading…</div>;
  }

  return (
    <div style={{ minHeight: "100vh", width: "100%", background: "#0F0E0C", color: "#E8E4DE", fontFamily: "'Fraunces', Georgia, serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400&family=JetBrains+Mono:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; }
        html, body, #root { margin: 0; padding: 0; width: 100%; min-height: 100vh; background: #0F0E0C; }
        .mono { font-family: 'JetBrains Mono', monospace; }
        .serif { font-family: 'Fraunces', Georgia, serif; }
        input, textarea, select, button { font-family: inherit; }
        input:focus, textarea:focus, select:focus { outline: none; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes growWidth { from { width: 0; } to { width: var(--w); } }
        @keyframes growHeight { from { height: 0; } to { height: var(--h); } }
        .card { animation: fadeUp 0.5s ease-out both; }
        .bar-h { animation: growWidth 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .bar-v { animation: growHeight 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .hover-lift { transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1); }
        .hover-lift:hover { transform: translateY(-2px); border-color: #C9A961 !important; }
        .grain { position: fixed; inset: 0; pointer-events: none; opacity: 0.03; z-index: 1; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
        .btn-primary { background: #C9A961; color: #0F0E0C; border: none; padding: 10px 18px; border-radius: 2px; font-weight: 600; cursor: pointer; font-family: 'JetBrains Mono', monospace; font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; transition: all 0.2s; }
        .btn-primary:hover { background: #D4B876; transform: translateY(-1px); }
        .btn-ghost { background: transparent; color: #E8E4DE; border: 1px solid #2A2824; padding: 10px 18px; border-radius: 2px; cursor: pointer; font-family: 'JetBrains Mono', monospace; font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; transition: all 0.2s; }
        .btn-ghost:hover { border-color: #C9A961; color: #C9A961; }
        .input-field { background: #17160F; color: #E8E4DE; border: 1px solid #2A2824; padding: 12px 14px; border-radius: 2px; font-size: 14px; width: 100%; font-family: 'Fraunces', Georgia, serif; transition: border-color 0.2s; }
        .input-field:focus { border-color: #C9A961; }
        .input-field::placeholder { color: #5A5650; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: #0F0E0C; }
        ::-webkit-scrollbar-thumb { background: #2A2824; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #C9A961; }
      `}</style>

      <div className="grain"></div>

      <div style={{ maxWidth: 1600, margin: "0 auto", padding: "40px 48px 80px", position: "relative", zIndex: 2, width: "100%" }}>
        <header style={{ marginBottom: 48, display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: "1px solid #2A2824", paddingBottom: 32 }}>
          <div>
            <div className="mono" style={{ fontSize: 11, color: "#8B8680", letterSpacing: "0.2em", marginBottom: 12, textTransform: "uppercase" }}>
              / tracking · {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </div>
            <h1 style={{ margin: 0, fontSize: 56, fontWeight: 300, lineHeight: 1, letterSpacing: "-0.03em" }}>
              The Path To Greatness<span style={{ color: "#C9A961", fontStyle: "italic", fontWeight: 400 }}>.</span>
            </h1>
            <div className="mono" style={{ fontSize: 13, color: "#8B8680", marginTop: 16, letterSpacing: "0.02em" }}>
              {metrics.total} applications · {metrics.active} active · {metrics.offers} offer{metrics.offers !== 1 ? "s" : ""}
            </div>
          </div>
          <button className="btn-primary" onClick={() => { setEditing(null); setShowModal(true); }} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Plus size={14} strokeWidth={2.5} /> New Application
          </button>
        </header>

        <div style={{ display: "flex", gap: 32, marginBottom: 40, borderBottom: "1px solid #2A2824" }}>
          {[
            { key: "applications", label: "Applications", icon: Briefcase },
            { key: "analytics", label: "Analytics", icon: TrendingUp },
          ].map(t => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                background: "none", border: "none", padding: "16px 2px", cursor: "pointer",
                color: active ? "#C9A961" : "#8B8680",
                borderBottom: active ? "2px solid #C9A961" : "2px solid transparent",
                marginBottom: -1, display: "flex", alignItems: "center", gap: 10,
                fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase",
                transition: "all 0.2s"
              }}>
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === "applications" && (
          <ApplicationsView
            apps={filtered}
            allApps={apps}
            search={search} setSearch={setSearch}
            filterStage={filterStage} setFilterStage={setFilterStage}
            stageCounts={stageCounts}
            onEdit={(a) => { setEditing(a); setShowModal(true); }}
            onDelete={remove}
            onStageChange={(id, stage) => save(apps.map(a => a.id === id ? { ...a, stage, updatedDate: new Date().toISOString().slice(0,10) } : a))}
          />
        )}

        {tab === "analytics" && (
          <AnalyticsView metrics={metrics} funnel={funnel} weeklyActivity={weeklyActivity} companyBreakdown={companyBreakdown} stageCounts={stageCounts} sankeyData={sankeyData} dailyActivity={dailyActivity} apps={apps} />
        )}
      </div>

      {showModal && (
        <Modal
          onClose={() => { setShowModal(false); setEditing(null); }}
          onSave={addOrUpdate}
          initial={editing}
        />
      )}
    </div>
  );
}

function ApplicationsView({ apps, allApps, search, setSearch, filterStage, setFilterStage, stageCounts, onEdit, onDelete, onStageChange }) {
  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 400 }}>
          <Search size={14} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#5A5650" }} />
          <input className="input-field" placeholder="Search role, company, location…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 38 }} />
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <StageFilter current={filterStage} onChange={setFilterStage} label="All" value="all" count={allApps.length} />
          {STAGES.map(s => (
            <StageFilter key={s.key} current={filterStage} onChange={setFilterStage} label={s.label} value={s.key} count={stageCounts[s.key] || 0} color={s.color} />
          ))}
        </div>
      </div>

      {apps.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 20px", color: "#5A5650" }}>
          <div className="serif" style={{ fontSize: 32, fontStyle: "italic", marginBottom: 8 }}>Nothing here yet.</div>
          <div className="mono" style={{ fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase" }}>Add your first application to begin</div>
        </div>
      ) : (
        <div style={{ border: "1px solid #2A2824", borderRadius: 2, overflow: "hidden" }}>
          <div className="mono" style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 1.3fr 1fr 1fr 130px 80px", gap: 16, padding: "14px 20px", background: "#17160F", borderBottom: "1px solid #2A2824", fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: "#8B8680" }}>
            <div>Role</div>
            <div>Company</div>
            <div>Location</div>
            <div>Link</div>
            <div>Stage</div>
            <div>Updated</div>
            <div style={{ textAlign: "right" }}>Actions</div>
          </div>
          {apps.map((a, i) => (
            <div key={a.id} className="card hover-lift" style={{
              display: "grid", gridTemplateColumns: "2fr 1.5fr 1.3fr 1fr 1fr 130px 80px", gap: 16,
              padding: "20px", borderBottom: i < apps.length-1 ? "1px solid #1E1C18" : "none",
              alignItems: "center", animationDelay: `${i * 0.04}s`, cursor: "default",
              borderLeft: "2px solid transparent"
            }}>
              <div>
                <div className="serif" style={{ fontSize: 17, fontWeight: 500, color: "#E8E4DE" }}>{a.role}</div>
              </div>
              <div>
                <div className="serif" style={{ fontSize: 15, color: "#E8E4DE" }}>{a.company}</div>
              </div>
              <div className="mono" style={{ fontSize: 12, color: "#8B8680" }}>{a.location || "—"}</div>
              <div>
                {a.link ? (
                  <a href={a.link} target="_blank" rel="noopener noreferrer" className="mono" style={{
                    fontSize: 11, color: "#C9A961", textDecoration: "none", letterSpacing: "0.05em",
                    display: "inline-flex", alignItems: "center", gap: 6, borderBottom: "1px solid #C9A96144",
                    paddingBottom: 2, transition: "all 0.2s"
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = "#D4B876"; e.currentTarget.style.borderColor = "#D4B876"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "#C9A961"; e.currentTarget.style.borderColor = "#C9A96144"; }}>
                    View Posting <ExternalLink size={11} />
                  </a>
                ) : (
                  <span className="mono" style={{ fontSize: 11, color: "#5A5650" }}>—</span>
                )}
              </div>
              <div>
                <select value={a.stage} onChange={e => onStageChange(a.id, e.target.value)} className="mono" style={{
                  background: STAGE_MAP[a.stage].bg, color: STAGE_MAP[a.stage].color,
                  border: `1px solid ${STAGE_MAP[a.stage].color}33`, padding: "6px 10px", borderRadius: 2,
                  fontSize: 11, letterSpacing: "0.05em", textTransform: "uppercase", cursor: "pointer", width: "100%"
                }}>
                  {STAGES.map(s => <option key={s.key} value={s.key} style={{ background: "#17160F" }}>{s.label}</option>)}
                </select>
              </div>
              <div className="mono" style={{ fontSize: 11, color: "#5A5650" }}>{formatDate(a.updatedDate)}</div>
              <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                <button onClick={() => onEdit(a)} style={{ background: "none", border: "none", color: "#8B8680", padding: 8, cursor: "pointer", display: "flex" }} onMouseEnter={e => e.currentTarget.style.color="#C9A961"} onMouseLeave={e => e.currentTarget.style.color="#8B8680"}>
                  <Edit3 size={14} />
                </button>
                <button onClick={() => { if (confirm(`Delete "${a.role}" at ${a.company}?`)) onDelete(a.id); }} style={{ background: "none", border: "none", color: "#8B8680", padding: 8, cursor: "pointer", display: "flex" }} onMouseEnter={e => e.currentTarget.style.color="#8B6B6B"} onMouseLeave={e => e.currentTarget.style.color="#8B8680"}>
                  <Trash2 size={14} />
                </button>
              </div>
              {a.notes && (
                <div style={{ gridColumn: "1 / -1", marginTop: 4, paddingTop: 12, borderTop: "1px dashed #2A2824" }}>
                  <div className="serif" style={{ fontSize: 13, color: "#8B8680", fontStyle: "italic", lineHeight: 1.6 }}>{a.notes}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StageFilter({ current, onChange, label, value, count, color }) {
  const active = current === value;
  return (
    <button onClick={() => onChange(value)} className="mono" style={{
      background: active ? (color ? `${color}22` : "#C9A96122") : "transparent",
      color: active ? (color || "#C9A961") : "#8B8680",
      border: `1px solid ${active ? (color ? `${color}66` : "#C9A96166") : "#2A2824"}`,
      padding: "8px 14px", borderRadius: 2, cursor: "pointer", fontSize: 11, letterSpacing: "0.05em",
      textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8, transition: "all 0.2s"
    }}>
      {label} <span style={{ opacity: 0.6, fontSize: 10 }}>{count}</span>
    </button>
  );
}

function AnalyticsView({ metrics, funnel, weeklyActivity, companyBreakdown, stageCounts, sankeyData, dailyActivity, apps }) {
  return (
    <div>
      <div className="card" style={{ marginBottom: 20, border: "1px solid #2A2824", borderRadius: 2, background: "#17160F", padding: "20px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0 }}>
          <CompactMetric label="Total" value={metrics.total} />
          <CompactMetric label="Active" value={metrics.active} divider />
          <CompactMetric label="This Week" value={metrics.thisWeek} divider />
          <CompactMetric label="Interviews" value={metrics.interviews} divider />
          <CompactMetric label="Offers" value={metrics.offers} divider highlight />
          <CompactMetric label="Response" value={`${metrics.responseRate}%`} divider muted />
          <CompactMetric label="Offer Rate" value={`${metrics.offerRate}%`} divider muted />
        </div>
      </div>

      <div className="card" style={{ animationDelay: "0.1s", marginBottom: 20, border: "1px solid #2A2824", borderRadius: 2, padding: "28px 32px", background: "#17160F" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
            <div className="mono" style={{ fontSize: 10, color: "#8B8680", letterSpacing: "0.2em", textTransform: "uppercase" }}>/ journey</div>
            <h2 className="serif" style={{ margin: 0, fontSize: 22, fontWeight: 400, letterSpacing: "-0.02em" }}>The Arc of Pursuit</h2>
          </div>
          <div className="serif" style={{ fontSize: 13, color: "#8B8680", fontStyle: "italic" }}>Each ring is a stage. Each gold notch is your position.</div>
        </div>
        <RadialJourney funnel={funnel} stageCounts={stageCounts} total={metrics.total} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 20 }}>
        <div className="card" style={{ animationDelay: "0.15s", border: "1px solid #2A2824", borderRadius: 2, padding: "24px 28px", background: "#17160F" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 20, borderBottom: "1px solid #2A2824", paddingBottom: 14 }}>
            <div className="mono" style={{ fontSize: 10, color: "#8B8680", letterSpacing: "0.2em", textTransform: "uppercase" }}>/ ledger</div>
            <h3 className="serif" style={{ margin: 0, fontSize: 16, fontWeight: 400 }}>By the Numbers</h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {STAGES.map((s, i) => {
              const count = stageCounts[s.key] || 0;
              const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0;
              return (
                <div key={s.key} className="card" style={{
                  animationDelay: `${0.2 + i * 0.05}s`,
                  display: "grid", gridTemplateColumns: "28px 1fr auto auto",
                  gap: 14, alignItems: "baseline",
                  padding: "14px 0",
                  borderBottom: i < STAGES.length - 1 ? "1px dashed #2A2824" : "none"
                }}>
                  <div className="mono" style={{ fontSize: 10, color: "#5A5650", letterSpacing: "0.1em" }}>
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <div>
                    <div className="serif" style={{ fontSize: 15, color: "#E8E4DE", fontWeight: 400 }}>{s.label}</div>
                    <div style={{ height: 2, background: "#0F0E0C", marginTop: 6, borderRadius: 1, overflow: "hidden" }}>
                      <div className="bar-h" style={{
                        "--w": `${pct}%`, width: `${pct}%`, height: "100%",
                        background: s.color, animationDelay: `${0.3 + i * 0.05}s`
                      }} />
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 10, color: "#5A5650", letterSpacing: "0.1em", textTransform: "uppercase", minWidth: 40, textAlign: "right" }}>
                    {pct}%
                  </div>
                  <div className="serif" style={{
                    fontSize: 26, color: count > 0 ? s.color : "#3A3832",
                    fontWeight: 300, letterSpacing: "-0.03em", lineHeight: 1, minWidth: 32, textAlign: "right"
                  }}>
                    {count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ animationDelay: "0.2s", border: "1px solid #2A2824", borderRadius: 2, padding: "24px 28px", background: "#17160F" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20, borderBottom: "1px solid #2A2824", paddingBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <div className="mono" style={{ fontSize: 10, color: "#8B8680", letterSpacing: "0.2em", textTransform: "uppercase" }}>/ cadence</div>
              <h3 className="serif" style={{ margin: 0, fontSize: 16, fontWeight: 400 }}>Last 84 Days</h3>
            </div>
            <div className="mono" style={{ fontSize: 10, color: "#5A5650", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              {dailyActivity.total} apps · {dailyActivity.activeDays} active days
            </div>
          </div>
          <Heatmap days={dailyActivity.days} />
        </div>
      </div>
    </div>
  );
}

function CompactMetric({ label, value, divider, highlight, muted }) {
  return (
    <div style={{
      padding: "4px 18px",
      borderLeft: divider ? "1px solid #2A2824" : "none",
      display: "flex", flexDirection: "column", gap: 4
    }}>
      <div className="mono" style={{ fontSize: 9, color: "#8B8680", letterSpacing: "0.15em", textTransform: "uppercase" }}>{label}</div>
      <div className="serif" style={{
        fontSize: 28,
        color: highlight ? "#C9A961" : (muted ? "#A8A49E" : "#E8E4DE"),
        fontWeight: 300,
        letterSpacing: "-0.03em",
        lineHeight: 1
      }}>{value}</div>
    </div>
  );
}

function RadialJourney({ funnel, stageCounts, total }) {
  const size = 360;
  const center = size / 2;
  const outerR = 160;
  const ringGap = 22;
  const ringThickness = 14;

  const stages = funnel.map((f, i) => {
    const pct = total > 0 ? (f.value / total) : 0;
    const r = outerR - i * ringGap;
    return { ...f, pct, radius: r, color: STAGE_MAP[f.key].color };
  });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 40, alignItems: "center" }}>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <svg viewBox={`0 0 ${size} ${size}`} style={{ width: "100%", maxWidth: 400, height: "auto" }}>
          <defs>
            <radialGradient id="center-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#C9A961" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#C9A961" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx={center} cy={center} r={40} fill="url(#center-glow)" />

          {stages.map((s) => (
            <circle
              key={`bg-${s.key}`}
              cx={center} cy={center} r={s.radius}
              fill="none"
              stroke="#2A2824"
              strokeWidth={ringThickness}
              strokeOpacity="0.4"
            />
          ))}

          {stages.map((s, i) => {
            if (s.pct === 0) return null;
            const circumference = 2 * Math.PI * s.radius;
            const filledLength = s.pct * circumference;

            return (
              <circle
                key={`arc-${s.key}`}
                cx={center} cy={center} r={s.radius}
                fill="none"
                stroke={s.color}
                strokeWidth={ringThickness}
                strokeLinecap="round"
                strokeDasharray={`${filledLength} ${circumference}`}
                strokeDashoffset={0}
                transform={`rotate(-90 ${center} ${center})`}
                style={{
                  animation: `dashIn-${i} 1.2s cubic-bezier(0.22, 1, 0.36, 1) ${0.3 + i * 0.12}s both`,
                }}
              />
            );
          })}

          <style>{stages.map((s, i) => {
            const circumference = 2 * Math.PI * s.radius;
            const filledLength = s.pct * circumference;
            return `@keyframes dashIn-${i} { from { stroke-dasharray: 0 ${circumference}; } to { stroke-dasharray: ${filledLength} ${circumference}; } }`;
          }).join("\n")}</style>

          <text x={center} y={center - 8} textAnchor="middle" fill="#E8E4DE" fontSize="36" fontFamily="Fraunces, Georgia, serif" fontWeight="300" letterSpacing="-0.03em">
            {total}
          </text>
          <text x={center} y={center + 16} textAnchor="middle" fill="#8B8680" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="0.2em">
            TOTAL
          </text>
        </svg>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {stages.map((s, i) => {
          const pct = Math.round(s.pct * 100);
          const prev = i > 0 ? stages[i-1].value : s.value;
          const conversionFromPrev = prev > 0 ? Math.round((s.value / prev) * 100) : 100;
          return (
            <div key={s.key} className="card" style={{
              animationDelay: `${0.4 + i * 0.08}s`,
              display: "grid", gridTemplateColumns: "16px 1fr auto auto", gap: 14, alignItems: "center",
              paddingBottom: i < stages.length - 1 ? 14 : 0,
              borderBottom: i < stages.length - 1 ? "1px solid #2A2824" : "none"
            }}>
              <div style={{ width: 10, height: 10, background: s.color, borderRadius: 1 }} />
              <div>
                <div className="serif" style={{ fontSize: 15, color: "#E8E4DE" }}>{s.label}</div>
                <div className="mono" style={{ fontSize: 10, color: "#5A5650", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>
                  {i === 0 ? "entry point" : `${conversionFromPrev}% from prev`}
                </div>
              </div>
              <div className="mono" style={{ fontSize: 11, color: "#8B8680", letterSpacing: "0.1em", textAlign: "right" }}>
                {pct}%
              </div>
              <div className="serif" style={{
                fontSize: 28, color: s.value > 0 ? "#E8E4DE" : "#3A3832",
                fontWeight: 300, letterSpacing: "-0.03em", lineHeight: 1, minWidth: 40, textAlign: "right"
              }}>
                {s.value}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Heatmap({ days }) {
  const weeks = [];
  const max = Math.max(...days.map(d => d.count), 1);

  const firstDay = days[0].date.getDay();
  const padded = [...Array(firstDay).fill(null), ...days];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }

  const cellSize = 13;
  const gap = 3;
  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((w, i) => {
    const firstRealDay = w.find(d => d !== null);
    if (firstRealDay) {
      const m = firstRealDay.date.getMonth();
      if (m !== lastMonth) {
        monthLabels.push({ weekIdx: i, label: firstRealDay.date.toLocaleDateString("en-US", { month: "short" }).toUpperCase() });
        lastMonth = m;
      }
    }
  });

  const intensity = (count) => {
    if (count === 0) return "#1E1C18";
    const ratio = count / max;
    if (ratio < 0.35) return "#5A4A30";
    if (ratio < 0.7) return "#8A7340";
    return "#C9A961";
  };

  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ display: "flex", flexDirection: "column", gap, paddingTop: 18 }}>
          {dayLabels.map((d, i) => (
            <div key={i} className="mono" style={{ height: cellSize, fontSize: 8, color: "#5A5650", display: "flex", alignItems: "center", width: 10, opacity: i % 2 === 1 ? 1 : 0.3 }}>
              {d}
            </div>
          ))}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ position: "relative", height: 14, marginBottom: 4 }}>
            {monthLabels.map(m => (
              <div
                key={m.weekIdx}
                className="mono"
                style={{
                  position: "absolute",
                  left: m.weekIdx * (cellSize + gap),
                  fontSize: 9,
                  color: "#8B8680",
                  letterSpacing: "0.1em"
                }}
              >
                {m.label}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap }}>
            {weeks.map((w, wi) => (
              <div key={wi} style={{ display: "flex", flexDirection: "column", gap }}>
                {w.map((d, di) => {
                  if (d === null) return <div key={di} style={{ width: cellSize, height: cellSize }} />;
                  return (
                    <div
                      key={di}
                      title={`${d.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}: ${d.count} app${d.count !== 1 ? "s" : ""}`}
                      className="card"
                      style={{
                        width: cellSize,
                        height: cellSize,
                        background: intensity(d.count),
                        borderRadius: 2,
                        border: d.count > 0 ? `1px solid ${intensity(d.count)}` : "1px solid #252320",
                        animationDelay: `${0.3 + (wi * 7 + di) * 0.005}s`,
                        animationDuration: "0.3s",
                        cursor: "default",
                        transition: "transform 0.15s"
                      }}
                      onMouseEnter={e => e.currentTarget.style.transform = "scale(1.3)"}
                      onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end", marginTop: 16 }}>
        <span className="mono" style={{ fontSize: 9, color: "#5A5650", letterSpacing: "0.1em" }}>LESS</span>
        {["#1E1C18", "#5A4A30", "#8A7340", "#C9A961"].map(c => (
          <div key={c} style={{ width: 11, height: 11, background: c, borderRadius: 2, border: "1px solid #252320" }} />
        ))}
        <span className="mono" style={{ fontSize: 9, color: "#5A5650", letterSpacing: "0.1em" }}>MORE</span>
      </div>
    </div>
  );
}

function Modal({ onClose, onSave, initial }) {
  const [form, setForm] = useState(initial || {
    role: "", company: "", location: "", link: "", stage: "applied", notes: ""
  });

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.role.trim() || !form.company.trim()) {
      alert("Role and company are required");
      return;
    }
    onSave(form);
  };

  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20,
      animation: "fadeUp 0.25s ease-out"
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "#17160F", border: "1px solid #2A2824", borderRadius: 2,
        width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", padding: 40, position: "relative"
      }}>
        <button onClick={onClose} style={{ position: "absolute", top: 20, right: 20, background: "none", border: "none", color: "#8B8680", cursor: "pointer", padding: 4, display: "flex" }}>
          <X size={18} />
        </button>
        <div className="mono" style={{ fontSize: 10, color: "#8B8680", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>
          / {initial ? "edit" : "new"}
        </div>
        <h2 className="serif" style={{ margin: "0 0 32px", fontSize: 32, fontWeight: 400, letterSpacing: "-0.02em" }}>
          {initial ? "Edit Application" : "New Application"}
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Field label="Role *">
            <input className="input-field" value={form.role} onChange={e => update("role", e.target.value)} placeholder="Senior Frontend Engineer" />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Field label="Company *">
              <input className="input-field" value={form.company} onChange={e => update("company", e.target.value)} placeholder="Acme Inc." />
            </Field>
            <Field label="Location">
              <input className="input-field" value={form.location} onChange={e => update("location", e.target.value)} placeholder="Remote / City" />
            </Field>
          </div>
          <Field label="Application Link">
            <input className="input-field" value={form.link} onChange={e => update("link", e.target.value)} placeholder="https://…" />
          </Field>
          <Field label="Stage">
            <select className="input-field" value={form.stage} onChange={e => update("stage", e.target.value)}>
              {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Notes">
            <textarea className="input-field" value={form.notes} onChange={e => update("notes", e.target.value)} rows={3} placeholder="Referrer, contacts, interview prep notes…" style={{ resize: "vertical", fontFamily: "'Fraunces', Georgia, serif" }} />
          </Field>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 32, justifyContent: "flex-end" }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={submit}>{initial ? "Save Changes" : "Add Application"}</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mono" style={{ display: "block", fontSize: 10, color: "#8B8680", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 8 }}>{label}</label>
      {children}
    </div>
  );
}

function formatDate(s) {
  if (!s) return "—";
  const d = new Date(s);
  const now = new Date();
  const days = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days/7)}w ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
