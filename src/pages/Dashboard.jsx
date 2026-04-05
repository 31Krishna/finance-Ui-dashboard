import transactions from "../data/transaction";
import { useState, useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar, CartesianGrid
} from "recharts";

/* ─── Google Font injected once ─────────────────────────────────────────── */
const FontLink = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
    * { font-family: 'DM Sans', sans-serif; box-sizing: border-box; }
    .mono { font-family: 'DM Mono', monospace; }
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #334155; border-radius: 99px; }
    .card-hover { transition: transform 0.18s ease, box-shadow 0.18s ease; }
    .card-hover:hover { transform: translateY(-2px); }
    .fade-in { animation: fadeIn 0.4s ease both; }
    @keyframes fadeIn { from { opacity:0; transform:translateY(8px);} to { opacity:1; transform:none;} }
    .row-hover:hover td { background: rgba(99,102,241,0.06); }
  `}</style>
);

/* ─── Tokens ─────────────────────────────────────────────────────────────── */
const T = {
  dark: {
    bg:       "#0d1117",
    surface:  "#161b22",
    surface2: "#1c2333",
    border:   "#30363d",
    text:     "#e6edf3",
    muted:    "#8b949e",
    accent:   "#6366f1",
  },
  light: {
    bg:       "#f4f6f9",
    surface:  "#ffffff",
    surface2: "#f0f2f5",
    border:   "#e2e8f0",
    text:     "#0f172a",
    muted:    "#64748b",
    accent:   "#6366f1",
  },
};

/* ─── Summary Card ───────────────────────────────────────────────────────── */
const SummaryCard = ({ title, value, sub, accent, icon, dark }) => {
  const tk = dark ? T.dark : T.light;
  return (
    <div className="card-hover fade-in rounded-2xl p-5" style={{
      background: tk.surface,
      border: `1px solid ${tk.border}`,
    }}>
      <div className="flex justify-between items-start mb-3">
        <p style={{ color: tk.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" }}>{title}</p>
        <span style={{ fontSize: 20 }}>{icon}</span>
      </div>
      <p className="mono" style={{ color: accent, fontSize: 26, fontWeight: 700, letterSpacing: "-0.5px" }}>
        ₹{value.toLocaleString("en-IN")}
      </p>
      {sub && <p style={{ color: tk.muted, fontSize: 11, marginTop: 6 }}>{sub}</p>}
    </div>
  );
};

/* ─── Section Shell ──────────────────────────────────────────────────────── */
const Section = ({ title, sub, children, dark }) => {
  const tk = dark ? T.dark : T.light;
  return (
    <div className="fade-in rounded-2xl p-4 sm:p-5" style={{ background: tk.surface, border: `1px solid ${tk.border}` }}>
      {title && (
        <div className="mb-4">
          <h2 style={{ color: tk.text, fontSize: 15, fontWeight: 700 }}>{title}</h2>
          {sub && <p style={{ color: tk.muted, fontSize: 12, marginTop: 2 }}>{sub}</p>}
        </div>
      )}
      {children}
    </div>
  );
};

/* ─── Badge ──────────────────────────────────────────────────────────────── */
const Badge = ({ type }) => (
  <span style={{
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: 99,
    fontSize: 11,
    fontWeight: 600,
    background: type === "income" ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
    color: type === "income" ? "#22c55e" : "#ef4444",
    letterSpacing: "0.02em",
  }}>
    {type}
  </span>
);

/* ─── Custom Tooltip ─────────────────────────────────────────────────────── */
const ChartTooltip = ({ active, payload, label, dark }) => {
  if (!active || !payload?.length) return null;
  const tk = dark ? T.dark : T.light;
  return (
    <div style={{ background: tk.surface2, border: `1px solid ${tk.border}`, borderRadius: 10, padding: "8px 12px" }}>
      <p style={{ color: tk.muted, fontSize: 11, marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 600 }} className="mono">
          ₹{Number(p.value).toLocaleString("en-IN")}
        </p>
      ))}
    </div>
  );
};

/* ─── Input helper ───────────────────────────────────────────────────────── */
const Field = ({ label, children }) => (
  <div>
    <label style={{ fontSize: 11, fontWeight: 600, color: "#8b949e", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 5 }}>
      {label}
    </label>
    {children}
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════ */
const Dashboard = () => {
  const [dark, setDark]   = useState(true);
  const [role, setRole]   = useState("viewer");
  const tk = dark ? T.dark : T.light;

  const [list, setList] = useState(() => {
    try { const s = localStorage.getItem("txns"); return s ? JSON.parse(s) : transactions; }
    catch { return transactions; }
  });

  const [search, setSearch]   = useState("");
  const [filter, setFilter]   = useState("all");
  const [sortBy, setSortBy]   = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm]       = useState({ type: "income", amount: "", category: "", date: "" });
  const [editModal, setEditModal] = useState(false);
  const [editData, setEditData]   = useState({ id: null, type: "income", amount: "", category: "", date: "" });

  /* ── Stats ── */
  const income   = list.filter(t => t.type === "income") .reduce((a, t) => a + t.amount, 0);
  const expenses = list.filter(t => t.type === "expense").reduce((a, t) => a + t.amount, 0);
  const balance  = income - expenses;
  const savingsRate = income > 0 ? ((balance / income) * 100).toFixed(1) : "0.0";
  const avgExp      = list.filter(t => t.type === "expense").length
    ? Math.round(expenses / list.filter(t => t.type === "expense").length)
    : 0;

  /* ── Filtered + Sorted ── */
  const filtered = useMemo(() => [...list]
    .filter(t => t.category.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || t.type === filter))
    .sort((a, b) => {
      const va = sortBy === "amount" ? Number(a[sortBy]) : a[sortBy];
      const vb = sortBy === "amount" ? Number(b[sortBy]) : b[sortBy];
      return sortDir === "asc" ? (va < vb ? -1 : 1) : (va > vb ? -1 : 1);
    }), [list, search, filter, sortBy, sortDir]);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  };
  const sortArrow = (col) => sortBy === col ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  /* ── Chart data ── */
  let run = 0;
  const trendData = [...list].sort((a,b) => a.date.localeCompare(b.date)).map(t => {
    run += t.type === "income" ? t.amount : -t.amount;
    return { date: t.date.slice(5), balance: run };
  });

  const catData = Object.values(
    list.filter(t => t.type === "expense").reduce((acc, t) => {
      acc[t.category] = acc[t.category] || { name: t.category, value: 0 };
      acc[t.category].value += t.amount;
      return acc;
    }, {})
  );

  const monthlyData = useMemo(() => {
    const m = {};
    list.forEach(t => {
      const mo = t.date.slice(0, 7);
      if (!m[mo]) m[mo] = { month: mo.slice(5), income: 0, expenses: 0 };
      m[mo][t.type === "income" ? "income" : "expenses"] += t.amount;
    });
    return Object.values(m).sort((a,b) => a.month.localeCompare(b.month));
  }, [list]);

  const COLORS = ["#6366f1","#f97316","#eab308","#ec4899","#14b8a6","#22c55e"];

  const topCat = catData.reduce((m,c) => c.value > m.value ? c : m, { value: 0, name: "—" });
  const lowCat = catData.reduce((m,c) => c.value < m.value ? c : m, { value: Infinity, name: "—" });

  /* ── Persist ── */
  const persist = (updated) => {
    setList(updated);
    try { localStorage.setItem("txns", JSON.stringify(updated)); } catch {}
  };

  const handleAdd = () => {
    if (!form.amount || !form.category) return;
    persist([...list, { id: Date.now(), type: form.type, amount: Number(form.amount), category: form.category, date: form.date || new Date().toISOString().slice(0,10) }]);
    setShowAdd(false);
    setForm({ type: "income", amount: "", category: "", date: "" });
  };

  const handleEditSave = () => {
    if (!editData.amount || !editData.category) return;
    persist(list.map(t => t.id === editData.id ? { ...t, ...editData, amount: Number(editData.amount) } : t));
    setEditModal(false);
  };

  /* ── Input style ── */
  const inp = {
    width: "100%", padding: "9px 12px", borderRadius: 10, fontSize: 13,
    background: tk.surface2, border: `1px solid ${tk.border}`,
    color: tk.text, outline: "none",
  };

  /* ── Chart axis style ── */
  const axTick = { fill: tk.muted, fontSize: 10 };
  const gridCol = dark ? "#21262d" : "#f1f5f9";

  /* ════════════════════════════ RENDER ═══════════════════════════════════ */
  return (
    <div style={{ background: tk.bg, minHeight: "100vh", color: tk.text, overflowX: "hidden" }}>
      <FontLink />

      {/* ── Edit Modal ── */}
      {editModal && (
        <div style={{ position:"fixed", inset:0, zIndex:50, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:"0 16px" }}>
          <div className="fade-in" style={{ background: tk.surface, border:`1px solid ${tk.border}`, borderRadius:20, width:"100%", maxWidth:400, padding:24 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
              <h3 style={{ fontSize:16, fontWeight:700 }}>Edit Transaction</h3>
              <button onClick={() => setEditModal(false)} style={{ background:"none", border:"none", color: tk.muted, fontSize:18, cursor:"pointer" }}>✕</button>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              {[["Amount (₹)","amount","number"],["Category","category","text"],["Date","date","date"]].map(([label,key,type]) => (
                <Field key={key} label={label}>
                  <input type={type} value={editData[key]} onChange={e => setEditData({...editData,[key]:e.target.value})} style={inp} />
                </Field>
              ))}
              <Field label="Type">
                <select value={editData.type} onChange={e => setEditData({...editData,type:e.target.value})} style={inp}>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </Field>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:20 }}>
              <button onClick={handleEditSave} style={{ flex:1, background:tk.accent, color:"#fff", border:"none", borderRadius:10, padding:"10px 0", fontWeight:600, fontSize:14, cursor:"pointer" }}>Save Changes</button>
              <button onClick={() => setEditModal(false)} style={{ flex:1, background:tk.surface2, color:tk.text, border:`1px solid ${tk.border}`, borderRadius:10, padding:"10px 0", fontWeight:600, fontSize:14, cursor:"pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Wrapper ── */}
      <div style={{ maxWidth:1200, margin:"0 auto", padding:"20px 16px 40px" }}>

        {/* ── Header ── */}
        <div style={{ display:"flex", flexWrap:"wrap", gap:12, justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
          <div>
            <h1 style={{ fontSize:"clamp(20px,4vw,28px)", fontWeight:800, letterSpacing:"-0.5px", color:tk.text }}>
              Finance Dashboard
            </h1>
            <p style={{ color:tk.muted, fontSize:13, marginTop:2 }}>Personal financial overview</p>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, alignItems:"center" }}>
            <button onClick={() => setDark(!dark)} style={{
              background: tk.surface2, border:`1px solid ${tk.border}`, color:tk.text,
              borderRadius:10, padding:"7px 14px", fontSize:12, fontWeight:600, cursor:"pointer"
            }}>
              {dark ? "☀️ Light" : "🌙 Dark"}
            </button>
            <select value={role} onChange={e => setRole(e.target.value)} style={{
              background: tk.surface2, border:`1px solid ${tk.border}`, color:tk.text,
              borderRadius:10, padding:"7px 12px", fontSize:12, fontWeight:600, cursor:"pointer"
            }}>
              <option value="viewer">👁 Viewer</option>
              <option value="admin">🛠 Admin</option>
            </select>
            <span style={{
              background: role==="admin" ? "rgba(99,102,241,0.15)" : "rgba(148,163,184,0.15)",
              color: role==="admin" ? "#818cf8" : tk.muted,
              borderRadius:99, padding:"4px 12px", fontSize:11, fontWeight:700,
            }}>
              {role === "admin" ? "Admin Mode" : "View Only"}
            </span>
          </div>
        </div>

        {/* ── Summary Cards ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:14, marginBottom:20 }}>
          <SummaryCard dark={dark} title="Total Balance"  value={balance}  accent={balance>=0?"#6366f1":"#ef4444"} icon="⚖️" sub={`Savings rate: ${savingsRate}%`} />
          <SummaryCard dark={dark} title="Total Income"   value={income}   accent="#22c55e" icon="📈" sub={`${list.filter(t=>t.type==="income").length} income entries`} />
          <SummaryCard dark={dark} title="Total Expenses" value={expenses} accent="#ef4444" icon="📉" sub={`Avg ₹${avgExp.toLocaleString("en-IN")} per txn`} />
        </div>

        {/* ── Charts row ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))", gap:14, marginBottom:20 }}>

          {/* Line */}
          <Section dark={dark} title="Balance Trend" sub="Running balance over time">
            <div style={{ height:200 }}>
              {trendData.length === 0
                ? <EmptyState label="No transactions yet" />
                : <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{left:0,right:8,top:4,bottom:0}}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridCol} />
                      <XAxis dataKey="date" tick={axTick} interval="preserveStartEnd" />
                      <YAxis tick={axTick} width={52} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<ChartTooltip dark={dark} />} />
                      <Line type="monotone" dataKey="balance" stroke="#6366f1" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
              }
            </div>
          </Section>

          {/* Pie */}
          <Section dark={dark} title="Spending Breakdown" sub="Expenses by category">
            <div style={{ height:200 }}>
              {catData.length === 0
                ? <EmptyState label="No expenses recorded" />
                : <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={catData} dataKey="value" outerRadius="70%" innerRadius="35%"
                        label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`} labelLine={false}
                      >
                        {catData.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                      </Pie>
                      <Tooltip content={<ChartTooltip dark={dark} />} />
                      <Legend wrapperStyle={{fontSize:11,color:tk.muted}} />
                    </PieChart>
                  </ResponsiveContainer>
              }
            </div>
          </Section>
        </div>

        {/* ── Monthly Bar ── */}
        <div style={{ marginBottom:20 }}>
          <Section dark={dark} title="Monthly Comparison" sub="Income vs Expenses per month">
            <div style={{ height:200 }}>
              {monthlyData.length === 0
                ? <EmptyState label="No data available" />
                : <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData} margin={{left:0,right:8,top:4,bottom:0}} barCategoryGap="35%">
                      <CartesianGrid strokeDasharray="3 3" stroke={gridCol} />
                      <XAxis dataKey="month" tick={axTick} />
                      <YAxis tick={axTick} width={52} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
                      <Tooltip content={<ChartTooltip dark={dark} />} />
                      <Legend wrapperStyle={{fontSize:11,color:tk.muted}} />
                      <Bar dataKey="income"   name="Income"   fill="#22c55e" radius={[5,5,0,0]} />
                      <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[5,5,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
              }
            </div>
          </Section>
        </div>

        {/* ── Transactions ── */}
        <div style={{ marginBottom:20 }}>
          <Section dark={dark} title="Transactions" sub="All your financial activity">

            {/* Toolbar */}
            <div style={{ display:"flex", flexWrap:"wrap", gap:10, marginBottom:14, alignItems:"center" }}>
              <input
                type="text" placeholder="Search category…" value={search}
                onChange={e=>setSearch(e.target.value)}
                style={{ ...inp, flex:"1 1 160px", minWidth:0 }}
              />
              <select value={filter} onChange={e=>setFilter(e.target.value)}
                style={{ ...inp, width:"auto", flex:"0 0 130px" }}>
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              {role === "admin" && (
                <button onClick={() => setShowAdd(!showAdd)} style={{
                  background: showAdd ? tk.surface2 : tk.accent,
                  color: showAdd ? tk.text : "#fff",
                  border: `1px solid ${showAdd ? tk.border : "transparent"}`,
                  borderRadius:10, padding:"9px 16px", fontWeight:700, fontSize:13, cursor:"pointer", whiteSpace:"nowrap"
                }}>
                  {showAdd ? "✕ Cancel" : "+ Add"}
                </button>
              )}
            </div>

            {/* Add Form */}
            {showAdd && role === "admin" && (
              <div className="fade-in" style={{ background:tk.surface2, border:`1px solid ${tk.border}`, borderRadius:14, padding:16, marginBottom:14 }}>
                <p style={{ fontSize:12, fontWeight:700, color:tk.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>New Transaction</p>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:10 }}>
                  {[["Amount (₹)","amount","number","1500"],["Category","category","text","Food"],["Date","date","date",""]].map(([label,key,type,ph]) => (
                    <Field key={key} label={label}>
                      <input type={type} placeholder={ph} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} style={inp} />
                    </Field>
                  ))}
                  <Field label="Type">
                    <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})} style={inp}>
                      <option value="income">Income</option>
                      <option value="expense">Expense</option>
                    </select>
                  </Field>
                </div>
                <button onClick={handleAdd} style={{
                  marginTop:12, background:"#22c55e", color:"#fff", border:"none",
                  borderRadius:10, padding:"10px 24px", fontWeight:700, fontSize:13, cursor:"pointer"
                }}>
                  Save Transaction
                </button>
              </div>
            )}

            {/* Table */}
            <div style={{ border:`1px solid ${tk.border}`, borderRadius:14, overflow:"hidden" }}>
              <div style={{ overflowX:"auto" }}>
                <div style={{ maxHeight:320, overflowY:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse", minWidth:460 }}>
                    <thead>
                      <tr style={{ background:tk.surface2 }}>
                        {[["date","Date"],["category","Category"],["type","Type"],["amount","Amount"]].map(([col,label]) => (
                          <th key={col} onClick={()=>toggleSort(col)} style={{
                            padding:"10px 14px", textAlign: col==="amount"?"right":"left",
                            fontSize:11, fontWeight:700, color:tk.muted,
                            textTransform:"uppercase", letterSpacing:"0.05em",
                            cursor:"pointer", userSelect:"none", whiteSpace:"nowrap",
                            borderBottom:`1px solid ${tk.border}`,
                          }}>
                            {label}{sortArrow(col)}
                          </th>
                        ))}
                        {role==="admin" && (
                          <th style={{ padding:"10px 14px", fontSize:11, fontWeight:700, color:tk.muted, textTransform:"uppercase", letterSpacing:"0.05em", textAlign:"center", borderBottom:`1px solid ${tk.border}`, whiteSpace:"nowrap" }}>
                            Actions
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 ? (
                        <tr>
                          <td colSpan={role==="admin"?5:4} style={{ textAlign:"center", padding:"48px 20px" }}>
                            <EmptyState label={list.length===0 ? "No transactions yet. Add one!" : "No results match your search."} />
                          </td>
                        </tr>
                      ) : filtered.map(t => (
                        <tr key={t.id} className="row-hover" style={{ borderBottom:`1px solid ${tk.border}` }}>
                          <td className="mono" style={{ padding:"11px 14px", fontSize:12, color:tk.muted, whiteSpace:"nowrap" }}>{t.date}</td>
                          <td style={{ padding:"11px 14px", fontSize:13, fontWeight:500, maxWidth:110, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{t.category}</td>
                          <td style={{ padding:"11px 14px" }}><Badge type={t.type} /></td>
                          <td className="mono" style={{ padding:"11px 14px", textAlign:"right", fontSize:13, fontWeight:700, color: t.type==="income"?"#22c55e":"#ef4444", whiteSpace:"nowrap" }}>
                            {t.type==="income"?"+":"−"}₹{t.amount.toLocaleString("en-IN")}
                          </td>
                          {role==="admin" && (
                            <td style={{ padding:"11px 14px", textAlign:"center", whiteSpace:"nowrap" }}>
                              <button onClick={()=>{ setEditData({id:t.id,type:t.type,amount:t.amount,category:t.category,date:t.date}); setEditModal(true); }}
                                style={{ background:"none", border:"none", color:"#6366f1", fontWeight:600, fontSize:12, cursor:"pointer", marginRight:8 }}>Edit</button>
                              <button onClick={()=>persist(list.filter(x=>x.id!==t.id))}
                                style={{ background:"none", border:"none", color:"#ef4444", fontWeight:600, fontSize:12, cursor:"pointer" }}>Del</button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <p style={{ fontSize:11, color:tk.muted, marginTop:8, textAlign:"right" }}>
              Showing {filtered.length} of {list.length} transactions
            </p>
          </Section>
        </div>

        {/* ── Insights ── */}
        <Section dark={dark} title="Insights" sub="Key observations from your data">
          {list.length === 0 ? (
            <EmptyState label="Add transactions to see insights." />
          ) : (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:12 }}>
              {[
                { icon:"🔥", label:"Top Spending",    val: topCat.name,    sub:`₹${topCat.value?.toLocaleString("en-IN")}`,        color:"#ef4444" },
                { icon:"💚", label:"Lowest Spending",  val: lowCat.value===Infinity?"—":lowCat.name, sub: lowCat.value===Infinity?"":(`₹${lowCat.value?.toLocaleString("en-IN")}`), color:"#22c55e" },
                { icon:"💰", label:"Savings Rate",     val: `${savingsRate}%`, sub: Number(savingsRate)>=20?"Great habit! 🎉":"Try to save more", color: Number(savingsRate)>=20?"#22c55e":"#f59e0b" },
                { icon:"📊", label:"Total Txns",       val: list.length,    sub:`${list.filter(t=>t.type==="income").length} in · ${list.filter(t=>t.type==="expense").length} out`, color:"#6366f1" },
                { icon:"📈", label:"Avg Expense",      val:`₹${avgExp.toLocaleString("en-IN")}`, sub:"per transaction", color:"#f97316" },
                { icon:"⚖️", label:"Status",           val: balance>=0?"Surplus":"Deficit", sub:`₹${Math.abs(balance).toLocaleString("en-IN")}`, color: balance>=0?"#22c55e":"#ef4444" },
              ].map(({ icon, label, val, sub, color }) => (
                <div key={label} className="card-hover" style={{ background:tk.surface2, border:`1px solid ${tk.border}`, borderRadius:14, padding:"14px 16px" }}>
                  <p style={{ fontSize:18, marginBottom:6 }}>{icon}</p>
                  <p style={{ fontSize:11, color:tk.muted, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:4 }}>{label}</p>
                  <p style={{ fontSize:15, fontWeight:800, color, marginBottom:3 }}>{val}</p>
                  <p style={{ fontSize:11, color:tk.muted }}>{sub}</p>
                </div>
              ))}
            </div>
          )}
        </Section>

      </div>
    </div>
  );
};

/* ─── Empty State ────────────────────────────────────────────────────────── */
const EmptyState = ({ label }) => (
  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", minHeight:100, gap:8 }}>
    <span style={{ fontSize:32 }}>🔍</span>
    <p style={{ color:"#8b949e", fontSize:13, textAlign:"center" }}>{label}</p>
  </div>
);

export default Dashboard;

