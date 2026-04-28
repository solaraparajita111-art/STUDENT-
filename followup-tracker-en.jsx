import { useState, useEffect } from "react";

const KEY = "followup_tracker_en_v1";

const RISK_LEVELS = {
  high: { label: "High Risk", color: "#ef4444", bg: "rgba(239,68,68,0.15)", icon: "🔴" },
  medium: { label: "Medium Risk", color: "#f59e0b", bg: "rgba(245,158,11,0.15)", icon: "🟡" },
  low: { label: "Low Risk", color: "#10b981", bg: "rgba(16,185,129,0.15)", icon: "🟢" },
};

const CALL_STATUSES = [
  { key: "no_answer", label: "No Answer", color: "#ef4444", icon: "📵" },
  { key: "called_back", label: "Called Back", color: "#10b981", icon: "📞" },
  { key: "will_come", label: "Will Attend", color: "#6366f1", icon: "✅" },
  { key: "wont_come", label: "Dropped Out", color: "#6b7280", icon: "❌" },
  { key: "pending", label: "Not Called", color: "#9ca3af", icon: "⏳" },
];

const REASONS = [
  "Phone Off", "Was Busy", "Sick", "Family Issue",
  "Financial Problem", "Lost Interest", "Enrolled Elsewhere", "Unknown"
];

const sampleStudents = [
  { id: 1, name: "Rahul Islam", phone: "01712-345678", course: "Web Design", admitDate: "2025-04-01", risk: "high", callStatus: "no_answer", callAttempts: 3, lastContact: "2025-04-20", notes: "Phone off for 3 days", reason: "Phone Off" },
  { id: 2, name: "Sumaiya Khan", phone: "01813-456789", course: "Graphic Design", admitDate: "2025-04-03", risk: "medium", callStatus: "no_answer", callAttempts: 1, lastContact: "2025-04-22", notes: "", reason: "" },
  { id: 3, name: "Tanvir Hossain", phone: "01911-567890", course: "Web Design", admitDate: "2025-04-05", risk: "high", callStatus: "no_answer", callAttempts: 2, lastContact: "2025-04-19", notes: "Mentioned family issues earlier", reason: "Family Issue" },
];

function today() { return new Date().toISOString().split("T")[0]; }
function formatDate(d) {
  if (!d) return "—";
  const dt = new Date(d);
  return `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`;
}
function daysSince(d) {
  if (!d) return 0;
  return Math.floor((new Date() - new Date(d)) / 86400000);
}

export default function FollowupTracker() {
  const [students, setStudents] = useState([]);
  const [tab, setTab] = useState("dashboard");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ name: "", phone: "", course: "", admitDate: today(), risk: "medium", reason: "", notes: "" });
  const [callLog, setCallLog] = useState({});
  const [pulse, setPulse] = useState(null);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      setStudents(d.students || sampleStudents);
      setCallLog(d.callLog || {});
    } else {
      setStudents(sampleStudents);
    }
  }, []);

  const save = (s, cl) => localStorage.setItem(KEY, JSON.stringify({ students: s, callLog: cl }));

  const updateStudent = (id, updates) => {
    const updated = students.map(s => s.id === id ? { ...s, ...updates } : s);
    setStudents(updated);
    save(updated, callLog);
    setPulse(id);
    setTimeout(() => setPulse(null), 800);
  };

  const logCall = (studentId, outcome) => {
    const entry = { date: today(), outcome, time: new Date().toLocaleTimeString("en-US") };
    const updatedLog = { ...callLog, [studentId]: [...(callLog[studentId] || []), entry] };
    setCallLog(updatedLog);
    const noAnswerCount = (callLog[studentId] || []).filter(e => e.outcome === "no_answer").length + (outcome === "no_answer" ? 1 : 0);
    const newRisk = noAnswerCount >= 3 ? "high" : noAnswerCount >= 1 ? "medium" : "low";
    const st = students.find(s => s.id === studentId);
    const updated = students.map(s => s.id === studentId ? {
      ...s,
      callStatus: outcome,
      lastContact: today(),
      callAttempts: (s.callAttempts || 0) + 1,
      risk: outcome === "wont_come" ? "high" : outcome === "will_come" ? "low" : newRisk,
    } : s);
    setStudents(updated);
    save(updated, updatedLog);
    setPulse(studentId);
    setTimeout(() => setPulse(null), 800);
  };

  const addStudent = () => {
    if (!form.name || !form.phone) return;
    const newS = { ...form, id: Date.now(), callStatus: "pending", callAttempts: 0, lastContact: null };
    const updated = [...students, newS];
    setStudents(updated);
    save(updated, callLog);
    setForm({ name: "", phone: "", course: "", admitDate: today(), risk: "medium", reason: "", notes: "" });
    setShowAdd(false);
  };

  const deleteStudent = (id) => {
    const updated = students.filter(s => s.id !== id);
    setStudents(updated);
    save(updated, callLog);
    if (selected?.id === id) setSelected(null);
  };

  const filtered = students.filter(s => {
    if (filter === "high") return s.risk === "high";
    if (filter === "no_answer") return s.callStatus === "no_answer";
    if (filter === "pending") return s.callStatus === "pending";
    if (filter === "recovered") return s.callStatus === "will_come";
    return true;
  });

  const highRisk = students.filter(s => s.risk === "high").length;
  const noAnswer = students.filter(s => s.callStatus === "no_answer").length;
  const recovered = students.filter(s => s.callStatus === "will_come").length;
  const pending = students.filter(s => s.callStatus === "pending").length;
  const dropped = students.filter(s => s.callStatus === "wont_come").length;

  const sel = selected ? students.find(s => s.id === selected.id) : null;

  const inputStyle = {
    padding: "9px 12px", borderRadius: "6px", border: "1px solid #30363d",
    background: "#0d1117", color: "#e6edf3", fontFamily: "inherit", fontSize: "13px", width: "100%",
  };

  return (
    <div style={{ fontFamily: "'Inter', 'Segoe UI', sans-serif", minHeight: "100vh", background: "#0d1117", color: "#e6edf3" }}>
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #30363d; border-radius: 4px; }
        @keyframes pulseGreen { 0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0.4)} 50%{box-shadow:0 0 0 10px rgba(16,185,129,0)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideDown { from{opacity:0;max-height:0} to{opacity:1;max-height:600px} }
        button:hover { opacity: 0.88; }
        a:hover { opacity: 0.88; }
      `}</style>

      {/* Header */}
      <div style={{ background: "#161b22", borderBottom: "1px solid #21262d", padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: "18px", fontWeight: 700, color: "#f0883e", letterSpacing: "-0.3px" }}>
            📋 Student Follow-up Tracker
          </div>
          <div style={{ fontSize: "12px", color: "#8b949e", marginTop: "2px" }}>
            Admission follow-up & dropout prevention system
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          {[
            { k: "dashboard", l: "Dashboard" },
            { k: "list", l: "Students" },
            { k: "history", l: "Call Log" },
          ].map(t => (
            <button key={t.k} onClick={() => setTab(t.k)} style={{
              padding: "7px 16px", borderRadius: "6px", border: "none", cursor: "pointer",
              fontFamily: "inherit", fontSize: "13px",
              background: tab === t.k ? "#f0883e" : "#21262d",
              color: tab === t.k ? "#0d1117" : "#8b949e",
              fontWeight: tab === t.k ? 700 : 400,
              transition: "all 0.15s",
            }}>{t.l}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: "20px", maxWidth: "960px", margin: "0 auto" }}>

        {/* DASHBOARD */}
        {tab === "dashboard" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {highRisk > 0 && (
              <div style={{
                background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)",
                borderRadius: "10px", padding: "14px 18px", marginBottom: "20px",
                display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap",
              }}>
                <span style={{ fontSize: "24px" }}>⚠️</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: "#ef4444", fontSize: "15px" }}>
                    {highRisk} student{highRisk > 1 ? "s are" : " is"} at high dropout risk!
                  </div>
                  <div style={{ fontSize: "13px", color: "#8b949e", marginTop: "2px" }}>
                    Immediate follow-up required before they drop the course.
                  </div>
                </div>
                <button onClick={() => { setTab("list"); setFilter("high"); }} style={{
                  padding: "8px 16px", borderRadius: "6px", border: "1px solid #ef4444",
                  background: "transparent", color: "#ef4444", cursor: "pointer",
                  fontFamily: "inherit", fontSize: "12px", fontWeight: 700,
                }}>View Now →</button>
              </div>
            )}

            {/* Stat Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "12px", marginBottom: "24px" }}>
              {[
                { label: "Total Admitted", value: students.length, color: "#58a6ff", icon: "👥", f: "all" },
                { label: "High Risk", value: highRisk, color: "#ef4444", icon: "🔴", f: "high" },
                { label: "No Answer", value: noAnswer, color: "#f59e0b", icon: "📵", f: "no_answer" },
                { label: "Not Called", value: pending, color: "#8b949e", icon: "⏳", f: "pending" },
                { label: "Recovered", value: recovered, color: "#10b981", icon: "✅", f: "recovered" },
                { label: "Dropped Out", value: dropped, color: "#6b7280", icon: "❌", f: "all" },
              ].map(c => (
                <div key={c.label} onClick={() => { setTab("list"); setFilter(c.f); }} style={{
                  background: "#161b22", border: `1px solid ${c.color}25`,
                  borderRadius: "10px", padding: "16px 14px", cursor: "pointer",
                  transition: "border-color 0.2s, transform 0.1s",
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = c.color; e.currentTarget.style.transform = "translateY(-2px)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = `${c.color}25`; e.currentTarget.style.transform = "translateY(0)"; }}
                >
                  <div style={{ fontSize: "20px", marginBottom: "8px" }}>{c.icon}</div>
                  <div style={{ fontSize: "30px", fontWeight: 800, color: c.color, lineHeight: 1 }}>{c.value}</div>
                  <div style={{ fontSize: "11px", color: "#8b949e", marginTop: "6px", lineHeight: 1.3 }}>{c.label}</div>
                </div>
              ))}
            </div>

            {/* Recovery Rate */}
            <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: "10px", padding: "16px 18px", marginBottom: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ fontSize: "13px", color: "#8b949e", fontWeight: 600 }}>Overall Recovery Rate</span>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#10b981" }}>
                  {students.length ? Math.round((recovered / students.length) * 100) : 0}%
                </span>
              </div>
              <div style={{ background: "#21262d", borderRadius: "99px", height: "8px" }}>
                <div style={{
                  height: "8px", borderRadius: "99px",
                  background: "linear-gradient(90deg, #f0883e, #10b981)",
                  width: `${students.length ? (recovered / students.length) * 100 : 0}%`,
                  transition: "width 0.6s ease",
                }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "8px" }}>
                <span style={{ fontSize: "11px", color: "#8b949e" }}>{recovered} confirmed attending</span>
                <span style={{ fontSize: "11px", color: "#8b949e" }}>{students.length - recovered} still pending</span>
              </div>
            </div>

            {/* Priority Call List */}
            <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: "10px", overflow: "hidden" }}>
              <div style={{ padding: "14px 18px", borderBottom: "1px solid #21262d", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: 700, fontSize: "14px" }}>🎯 Priority Call List</div>
                <button onClick={() => { setShowAdd(true); setTab("list"); }} style={{
                  padding: "6px 14px", borderRadius: "6px", border: "none",
                  background: "#f0883e", color: "#0d1117", cursor: "pointer",
                  fontFamily: "inherit", fontSize: "12px", fontWeight: 700,
                }}>+ Add Student</button>
              </div>

              {students
                .filter(s => s.callStatus === "no_answer" || s.callStatus === "pending")
                .sort((a, b) => (b.callAttempts || 0) - (a.callAttempts || 0))
                .slice(0, 6)
                .map(s => {
                  const risk = RISK_LEVELS[s.risk];
                  return (
                    <div key={s.id} style={{
                      padding: "14px 18px", borderBottom: "1px solid #21262d10",
                      display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap",
                      animation: pulse === s.id ? "pulseGreen 0.8s" : "none",
                    }}>
                      <div style={{
                        width: "36px", height: "36px", borderRadius: "50%",
                        background: `${risk.color}15`, border: `2px solid ${risk.color}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "14px", flexShrink: 0,
                      }}>{risk.icon}</div>
                      <div style={{ flex: 1, minWidth: "130px" }}>
                        <div style={{ fontWeight: 600, fontSize: "14px" }}>{s.name}</div>
                        <div style={{ fontSize: "12px", color: "#8b949e" }}>
                          {s.phone} {s.course ? `· ${s.course}` : ""}
                        </div>
                        {s.lastContact && (
                          <div style={{ fontSize: "11px", color: daysSince(s.lastContact) > 3 ? "#f59e0b" : "#8b949e", marginTop: "2px" }}>
                            Last contact: {daysSince(s.lastContact)} day{daysSince(s.lastContact) !== 1 ? "s" : ""} ago
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{
                          padding: "3px 10px", borderRadius: "20px", fontSize: "11px",
                          background: risk.bg, color: risk.color,
                        }}>{s.callAttempts || 0} attempt{s.callAttempts !== 1 ? "s" : ""}</span>
                        <a href={`tel:${s.phone.replace(/-/g, "")}`} style={{
                          padding: "7px 14px", borderRadius: "6px", textDecoration: "none",
                          background: "#238636", color: "#fff", fontSize: "12px", fontWeight: 600,
                        }}>📞 Call</a>
                        <button onClick={() => logCall(s.id, "no_answer")} style={{
                          padding: "6px 10px", borderRadius: "6px", border: "1px solid #ef444440",
                          background: "rgba(239,68,68,0.08)", color: "#ef4444", cursor: "pointer",
                          fontFamily: "inherit", fontSize: "11px",
                        }}>📵 No Answer</button>
                        <button onClick={() => logCall(s.id, "will_come")} style={{
                          padding: "6px 10px", borderRadius: "6px", border: "1px solid #10b98140",
                          background: "rgba(16,185,129,0.08)", color: "#10b981", cursor: "pointer",
                          fontFamily: "inherit", fontSize: "11px",
                        }}>✅ Will Attend</button>
                      </div>
                    </div>
                  );
                })}
              {students.filter(s => s.callStatus === "no_answer" || s.callStatus === "pending").length === 0 && (
                <div style={{ padding: "36px", textAlign: "center", color: "#8b949e" }}>
                  🎉 All students have been contacted!
                </div>
              )}
            </div>
          </div>
        )}

        {/* STUDENTS LIST */}
        {tab === "list" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            {showAdd && (
              <div style={{ background: "#161b22", border: "1px solid #f0883e40", borderRadius: "10px", padding: "18px", marginBottom: "16px" }}>
                <div style={{ fontWeight: 700, marginBottom: "14px", color: "#f0883e" }}>Add New Student</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "10px" }}>
                  {[{ k: "name", p: "Full Name *" }, { k: "phone", p: "Phone Number *" }, { k: "course", p: "Course" }].map(f => (
                    <input key={f.k} placeholder={f.p} value={form[f.k]}
                      onChange={e => setForm({ ...form, [f.k]: e.target.value })}
                      style={inputStyle} />
                  ))}
                  <select value={form.risk} onChange={e => setForm({ ...form, risk: e.target.value })} style={inputStyle}>
                    <option value="low">🟢 Low Risk</option>
                    <option value="medium">🟡 Medium Risk</option>
                    <option value="high">🔴 High Risk</option>
                  </select>
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <button onClick={addStudent} style={{
                    padding: "8px 20px", borderRadius: "6px", border: "none",
                    background: "#f0883e", color: "#0d1117", fontFamily: "inherit",
                    fontWeight: 700, fontSize: "13px", cursor: "pointer",
                  }}>Save Student</button>
                  <button onClick={() => setShowAdd(false)} style={{
                    padding: "8px 16px", borderRadius: "6px", border: "1px solid #30363d",
                    background: "transparent", color: "#8b949e", fontFamily: "inherit",
                    fontSize: "13px", cursor: "pointer",
                  }}>Cancel</button>
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ display: "flex", gap: "6px", flex: 1, flexWrap: "wrap" }}>
                {[
                  { k: "all", l: `All (${students.length})` },
                  { k: "high", l: `High Risk (${highRisk})` },
                  { k: "no_answer", l: `No Answer (${noAnswer})` },
                  { k: "pending", l: `Pending (${pending})` },
                  { k: "recovered", l: `Recovered (${recovered})` },
                ].map(f => (
                  <button key={f.k} onClick={() => setFilter(f.k)} style={{
                    padding: "6px 12px", borderRadius: "20px", border: "none",
                    background: filter === f.k ? "#f0883e" : "#21262d",
                    color: filter === f.k ? "#0d1117" : "#8b949e",
                    fontFamily: "inherit", fontSize: "12px", cursor: "pointer",
                    fontWeight: filter === f.k ? 700 : 400,
                  }}>{f.l}</button>
                ))}
              </div>
              <button onClick={() => setShowAdd(true)} style={{
                padding: "7px 14px", borderRadius: "6px", border: "none",
                background: "#238636", color: "#fff", fontFamily: "inherit",
                fontSize: "12px", fontWeight: 700, cursor: "pointer",
              }}>+ Add New</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {filtered.map(s => {
                const st = CALL_STATUSES.find(c => c.key === s.callStatus) || CALL_STATUSES[4];
                const risk = RISK_LEVELS[s.risk];
                const isOpen = sel?.id === s.id;
                return (
                  <div key={s.id} style={{
                    background: "#161b22",
                    border: `1px solid ${isOpen ? "#f0883e" : "#21262d"}`,
                    borderRadius: "10px", overflow: "hidden",
                    animation: pulse === s.id ? "pulseGreen 0.8s" : "none",
                    transition: "border-color 0.2s",
                  }}>
                    <div style={{
                      padding: "14px 16px", display: "flex", alignItems: "center",
                      gap: "12px", flexWrap: "wrap", cursor: "pointer",
                    }} onClick={() => setSelected(isOpen ? null : s)}>
                      <div style={{
                        width: "40px", height: "40px", borderRadius: "50%",
                        background: `${risk.color}15`, border: `2px solid ${risk.color}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "15px", flexShrink: 0,
                      }}>{risk.icon}</div>
                      <div style={{ flex: 1, minWidth: "120px" }}>
                        <div style={{ fontWeight: 600 }}>{s.name}</div>
                        <div style={{ fontSize: "12px", color: "#8b949e" }}>{s.phone}{s.course ? ` · ${s.course}` : ""}</div>
                      </div>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "11px", background: `${st.color}15`, color: st.color }}>
                          {st.icon} {st.label}
                        </span>
                        <span style={{ fontSize: "11px", color: "#8b949e" }}>{s.callAttempts || 0} call{s.callAttempts !== 1 ? "s" : ""}</span>
                        {s.lastContact && (
                          <span style={{ fontSize: "11px", color: daysSince(s.lastContact) > 3 ? "#f59e0b" : "#8b949e" }}>
                            {daysSince(s.lastContact)}d ago
                          </span>
                        )}
                        <span style={{ color: "#8b949e", fontSize: "12px" }}>{isOpen ? "▲" : "▼"}</span>
                      </div>
                    </div>

                    {isOpen && (
                      <div style={{ padding: "16px", borderTop: "1px solid #21262d" }}>
                        <div style={{ fontSize: "12px", color: "#8b949e", marginBottom: "8px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                          Quick Call Update
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
                          {CALL_STATUSES.map(cs => (
                            <button key={cs.key} onClick={() => logCall(s.id, cs.key)} style={{
                              padding: "7px 12px", borderRadius: "6px",
                              border: `1px solid ${cs.color}35`,
                              background: s.callStatus === cs.key ? `${cs.color}18` : "transparent",
                              color: cs.color, cursor: "pointer", fontFamily: "inherit", fontSize: "12px",
                              fontWeight: s.callStatus === cs.key ? 700 : 400,
                            }}>{cs.icon} {cs.label}</button>
                          ))}
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                          <div>
                            <div style={{ fontSize: "11px", color: "#8b949e", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.4px" }}>Reason</div>
                            <select value={s.reason || ""} onChange={e => updateStudent(s.id, { reason: e.target.value })} style={inputStyle}>
                              <option value="">— Select Reason —</option>
                              {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                          </div>
                          <div>
                            <div style={{ fontSize: "11px", color: "#8b949e", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.4px" }}>Risk Level</div>
                            <select value={s.risk} onChange={e => updateStudent(s.id, { risk: e.target.value })} style={inputStyle}>
                              <option value="low">🟢 Low Risk</option>
                              <option value="medium">🟡 Medium Risk</option>
                              <option value="high">🔴 High Risk</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ marginBottom: "14px" }}>
                          <div style={{ fontSize: "11px", color: "#8b949e", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.4px" }}>Notes</div>
                          <textarea
                            value={s.notes || ""}
                            onChange={e => updateStudent(s.id, { notes: e.target.value })}
                            placeholder="Add notes about this student..."
                            rows={2}
                            style={{ ...inputStyle, resize: "vertical" }}
                          />
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                          <a href={`tel:${s.phone.replace(/-/g, "")}`} style={{
                            padding: "9px 20px", borderRadius: "6px", textDecoration: "none",
                            background: "#238636", color: "#fff", fontSize: "13px", fontWeight: 700,
                          }}>📞 Call {s.phone}</a>
                          <button onClick={() => deleteStudent(s.id)} style={{
                            padding: "8px 14px", borderRadius: "6px", border: "1px solid #ef444430",
                            background: "transparent", color: "#ef4444", cursor: "pointer",
                            fontFamily: "inherit", fontSize: "12px",
                          }}>🗑️ Remove</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div style={{ textAlign: "center", padding: "50px", color: "#8b949e" }}>No students found.</div>
              )}
            </div>
          </div>
        )}

        {/* CALL HISTORY */}
        {tab === "history" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            <div style={{ fontSize: "15px", fontWeight: 700, marginBottom: "16px" }}>📋 Call History</div>
            {students.map(s => {
              const logs = callLog[s.id] || [];
              if (logs.length === 0) return null;
              return (
                <div key={s.id} style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: "10px", marginBottom: "12px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 16px", borderBottom: "1px solid #21262d", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span style={{ fontWeight: 600 }}>{s.name}</span>
                      <span style={{ color: "#8b949e", fontSize: "12px", marginLeft: "8px" }}>— {s.phone}</span>
                    </div>
                    <span style={{ fontSize: "12px", color: "#8b949e" }}>{logs.length} call{logs.length !== 1 ? "s" : ""}</span>
                  </div>
                  {logs.slice().reverse().map((log, i) => {
                    const cs = CALL_STATUSES.find(c => c.key === log.outcome) || CALL_STATUSES[4];
                    return (
                      <div key={i} style={{ padding: "10px 16px", borderBottom: "1px solid #21262d0a", display: "flex", gap: "12px", alignItems: "center" }}>
                        <span style={{ fontSize: "16px" }}>{cs.icon}</span>
                        <div style={{ flex: 1 }}>
                          <span style={{ fontSize: "13px", color: cs.color, fontWeight: 600 }}>{cs.label}</span>
                          {log.note && <span style={{ fontSize: "12px", color: "#8b949e", marginLeft: "8px" }}>{log.note}</span>}
                        </div>
                        <span style={{ fontSize: "11px", color: "#8b949e" }}>{formatDate(log.date)} · {log.time}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {Object.values(callLog).every(v => v.length === 0) && (
              <div style={{ textAlign: "center", padding: "50px", color: "#8b949e" }}>No call logs yet.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
