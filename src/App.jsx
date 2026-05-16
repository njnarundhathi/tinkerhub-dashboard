import { useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

// ── Seed data ─────────────────────────────────────────────────────────────────
const SEED = {
  all: {
    total: 339, totalUniqueCampuses: 110,
    dist: { Ernakulam:74, Thiruvananthapuram:46, Kozhikode:28, Malappuram:28, Thrissur:27, Kottayam:26, Kollam:24, Alappuzha:22, Palakkad:15, Idukki:12, Pathanamthitta:12, Kannur:9, Kasaragod:6, Wayanad:1 },
    uniqueCampuses: { Ernakulam:25, Thrissur:14, Malappuram:12, Thiruvananthapuram:10, Kottayam:10, Kozhikode:9, Alappuzha:8, Kollam:7, Kannur:5, Idukki:4, Palakkad:4, Pathanamthitta:3, Kasaragod:2, Wayanad:1 },
    type: { Engineering:278, "Arts & Science":48, Other:2, Polytechnic:1 },
    gender: { Male:166, Female:163 },
    typeByDist: { Ernakulam:{ Engineering:66,"Arts & Science":7 }, Thiruvananthapuram:{ Engineering:46 }, Kozhikode:{ Engineering:20,"Arts & Science":8 }, Malappuram:{ Engineering:12,"Arts & Science":14,Other:1,Polytechnic:1 }, Thrissur:{ Engineering:19,"Arts & Science":8 }, Kottayam:{ Engineering:18,"Arts & Science":7,Other:1 }, Kollam:{ Engineering:24 }, Alappuzha:{ Engineering:22 }, Palakkad:{ Engineering:15 }, Idukki:{ Engineering:11,"Arts & Science":1 }, Pathanamthitta:{ Engineering:11,"Arts & Science":1 }, Kannur:{ Engineering:8,"Arts & Science":1 }, Kasaragod:{ Engineering:6 }, Wayanad:{ "Arts & Science":1 } },
  },
  selected: {
    total: 126, totalUniqueCampuses: 98,
    dist: { Ernakulam:33, Thrissur:13, Malappuram:13, Kottayam:11, Thiruvananthapuram:11, Kozhikode:10, Kollam:9, Alappuzha:8, Palakkad:5, Idukki:4, Kannur:3, Pathanamthitta:3, Kasaragod:2, Wayanad:1 },
    uniqueCampuses: { Ernakulam:24, Kottayam:10, Thrissur:12, Kozhikode:8, Thiruvananthapuram:8, Malappuram:8, Kollam:7, Alappuzha:6, Palakkad:4, Kannur:3, Idukki:3, Pathanamthitta:3, Kasaragod:2, Wayanad:1 },
    type: { Engineering:95, "Arts & Science":29, Polytechnic:1 },
    gender: { Male:72, Female:53 },
    typeByDist: { Ernakulam:{ Engineering:26,"Arts & Science":6 }, Kozhikode:{ Engineering:6,"Arts & Science":4 }, Alappuzha:{ Engineering:8 }, Kottayam:{ Engineering:6,"Arts & Science":5 }, Thrissur:{ Engineering:9,"Arts & Science":4 }, Palakkad:{ Engineering:5 }, Thiruvananthapuram:{ Engineering:11 }, Kannur:{ Engineering:3 }, Malappuram:{ Engineering:4,"Arts & Science":8,Polytechnic:1 }, Kollam:{ Engineering:9 }, Kasaragod:{ Engineering:2 }, Idukki:{ Engineering:4 }, Pathanamthitta:{ Engineering:2,"Arts & Science":1 }, Wayanad:{ "Arts & Science":1 } },
  },
};

const C = {
  eng:"#3b82f6", arts:"#f59e0b", poly:"#10b981", other:"#8b5cf6",
  male:"#60a5fa", female:"#f472b6", accent:"#3b82f6",
  bg:"#0f172a", card:"#1e293b", border:"#334155", text:"#f8fafc", muted:"#94a3b8",
};
const TYPE_COLORS = { Engineering:C.eng, "Arts & Science":C.arts, Polytechnic:C.poly, Other:C.other };

// ── Responsive hook ───────────────────────────────────────────────────────────
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

// ── Process records ───────────────────────────────────────────────────────────
function processRecords(records) {
  const processed = records.map(r => {
    const f = r.cellValuesByFieldId || {};
    const district    = f["fld7uFeISOYX4yoHC"];
    const collegeType = f["fld8tLUZjuvPJs8tR"];
    const gender      = f["fldUfDb98Z1y4k22i"];
    const selected    = f["fldzCDPvZxP7TLOrh"] || false;
    const campusLookup = f["fldkbhhUD52pQyK2w"] || {};
    const campusNames = [];
    for (const vals of Object.values(campusLookup.valuesByLinkedRecordId || {})) campusNames.push(...vals);
    return { district:district?.name||null, collegeType:collegeType?.name||null, gender:gender?.name||null, selected, campus:campusNames[0]||null };
  });
  function compute(recs) {
    const counter = arr => arr.reduce((acc,v) => { if(v) acc[v]=(acc[v]||0)+1; return acc; }, {});
    const dist=counter(recs.map(r=>r.district)), type=counter(recs.map(r=>r.collegeType)), gender=counter(recs.map(r=>r.gender));
    const globalCampuses=new Set(recs.map(r=>r.campus).filter(Boolean));
    const campusByDist={}, typeByDist={};
    for (const r of recs) {
      if(r.district&&r.campus)     { campusByDist[r.district]=campusByDist[r.district]||new Set(); campusByDist[r.district].add(r.campus); }
      if(r.district&&r.collegeType){ typeByDist[r.district]=typeByDist[r.district]||{}; typeByDist[r.district][r.collegeType]=(typeByDist[r.district][r.collegeType]||0)+1; }
    }
    return { total:recs.length, totalUniqueCampuses:globalCampuses.size, dist:Object.fromEntries(Object.entries(dist).sort((a,b)=>b[1]-a[1])), type, gender, uniqueCampuses:Object.fromEntries(Object.entries(campusByDist).map(([k,v])=>[k,v.size])), typeByDist };
  }
  return { all:compute(processed), selected:compute(processed.filter(r=>r.selected)) };
}

// ── Fetch live data ───────────────────────────────────────────────────────────
async function fetchLiveData() {
  const url = typeof window !== "undefined" && !window.location.hostname.includes("claude.ai")
    ? "/api/anthropic"
    : "https://api.anthropic.com/v1/messages";
  const headers = { "Content-Type": "application/json" };
  if (url.includes("anthropic.com")) {
    headers["anthropic-version"] = "2023-06-01";
    headers["anthropic-beta"]    = "mcp-client-2025-04-04";
  }
  const resp = await fetch(url, {
    method: "POST", headers,
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514", max_tokens: 1000,
      system: "You are a data fetcher. Use MCP tools as instructed and return only what is asked.",
      messages: [{ role:"user", content:`Use the Airtable MCP list_records_for_table tool with these exact parameters:
- baseId: "appdFV7VvqOIlQ36v"
- tableId: "tblzxUFCLYl49JGSt"
- fieldIds: ["fld7uFeISOYX4yoHC","fld8tLUZjuvPJs8tR","fldUfDb98Z1y4k22i","fldzCDPvZxP7TLOrh","fldkbhhUD52pQyK2w"]
- pageSize: 8000
Call the tool now and return only the raw JSON result from the tool with no commentary.` }],
      mcp_servers: [{ type:"url", url:"https://mcp.airtable.com/mcp", name:"airtable-mcp" }],
    }),
  });
  if (!resp.ok) { const b=await resp.text(); throw new Error(`API ${resp.status}: ${b.slice(0,200)}`); }
  const apiData = await resp.json();
  for (const block of apiData.content||[]) {
    if (block.type==="mcp_tool_result") {
      for (const inner of block.content||[]) {
        if (inner.type==="text") { try { const p=JSON.parse(inner.text); if(p.records) return processRecords(p.records); } catch {} }
      }
    }
  }
  for (const block of apiData.content||[]) {
    if (block.type==="text"&&block.text) {
      const m=block.text.match(/\{[\s\S]*?"records"\s*:\s*\[[\s\S]*?\]\s*\}/);
      if(m) { try { const p=JSON.parse(m[0]); if(p.records) return processRecords(p.records); } catch {} }
    }
  }
  throw new Error("Could not find Airtable records in API response.");
}

// ── UI Components ─────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color }) {
  return (
    <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:"16px 18px", flex:1, minWidth:130 }}>
      <div style={{ fontSize:10, color:C.muted, fontFamily:"'Space Mono',monospace", textTransform:"uppercase", letterSpacing:1 }}>{label}</div>
      <div style={{ fontSize:32, fontWeight:800, color:color||C.text, lineHeight:1.1, marginTop:5 }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:C.muted, marginTop:3 }}>{sub}</div>}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
      <div style={{ width:3, height:16, background:C.accent, borderRadius:4 }} />
      <h3 style={{ margin:0, fontSize:12, fontWeight:700, color:C.text, textTransform:"uppercase", letterSpacing:1 }}>{children}</h3>
    </div>
  );
}

function Card({ children, style:s={} }) {
  return <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:14, ...s }}>{children}</div>;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active||!payload?.length) return null;
  return (
    <div style={{ background:"#0f172a", border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 12px", fontSize:12, color:C.text }}>
      <div style={{ fontWeight:700, marginBottom:4, color:C.muted }}>{label}</div>
      {payload.map((p,i)=><div key={i} style={{ color:p.fill, marginBottom:2 }}>{p.name}: <b>{p.value}</b></div>)}
    </div>
  );
};

function DistrictBar({ data, isMobile }) {
  const chartData = Object.entries(data.dist).sort((a,b)=>b[1]-a[1])
    .map(([name,count])=>({ name:name.length>6?name.slice(0,6)+"…":name, count }));
  return (
    <ResponsiveContainer width="100%" height={isMobile ? 200 : 240}>
      <BarChart data={chartData} margin={{ top:5, right:5, left:-20, bottom:isMobile?40:30 }}>
        <XAxis dataKey="name" tick={{ fontSize:isMobile?8:10, fill:C.muted }} angle={-40} textAnchor="end" interval={0} />
        <YAxis tick={{ fontSize:10, fill:C.muted }} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill:"rgba(255,255,255,0.04)" }} />
        <Bar dataKey="count" name="Applications" fill={C.accent} radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function GenderDonut({ data, isMobile }) {
  const chartData = Object.entries(data.gender).map(([name,value])=>({name,value}));
  const total = chartData.reduce((s,d)=>s+d.value,0);
  const size = isMobile ? 110 : 130;
  const r1 = isMobile ? 30 : 38, r2 = isMobile ? 48 : 56;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
      <PieChart width={size} height={size}>
        <Pie data={chartData} cx={size/2-5} cy={size/2} innerRadius={r1} outerRadius={r2} dataKey="value" strokeWidth={0}>
          {chartData.map(e=><Cell key={e.name} fill={e.name==="Male"?C.male:C.female}/>)}
        </Pie>
      </PieChart>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {chartData.map(d=>(
          <div key={d.name} style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:10, height:10, borderRadius:2, background:d.name==="Male"?C.male:C.female }}/>
            <span style={{ fontSize:13, color:C.text }}>{d.name}</span>
            <span style={{ fontSize:14, fontWeight:700, color:C.text }}>{d.value}</span>
            <span style={{ fontSize:11, color:C.muted }}>({total>0?Math.round(d.value/total*100):0}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TypePieChart({ data, isMobile }) {
  const chartData = Object.entries(data.type).map(([name,value])=>({name,value}));
  const total = chartData.reduce((s,d)=>s+d.value,0);
  const size = isMobile ? 120 : 150;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
      <PieChart width={size} height={size}>
        <Pie data={chartData} cx={size/2-5} cy={size/2} innerRadius={size*0.24} outerRadius={size*0.42} dataKey="value" strokeWidth={2} stroke={C.bg}>
          {chartData.map(e=><Cell key={e.name} fill={TYPE_COLORS[e.name]||C.other}/>)}
        </Pie>
      </PieChart>
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {chartData.map(d=>(
          <div key={d.name} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div style={{ width:9, height:9, borderRadius:2, background:TYPE_COLORS[d.name]||C.other }}/>
            <span style={{ fontSize:11, color:C.muted }}>{d.name}</span>
            <span style={{ fontSize:12, fontWeight:700, color:C.text }}>{d.value}</span>
            <span style={{ fontSize:10, color:C.muted }}>({total>0?Math.round(d.value/total*100):0}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TypeByDistrictChart({ data, isMobile }) {
  const chartData = Object.entries(data.typeByDist)
    .sort((a,b)=>Object.values(b[1]).reduce((s,v)=>s+v,0)-Object.values(a[1]).reduce((s,v)=>s+v,0))
    .map(([name,types])=>({
      name:name.length>7?name.slice(0,7)+"…":name,
      Engineering:types.Engineering||0, "Arts & Science":types["Arts & Science"]||0,
      Polytechnic:types.Polytechnic||0, Other:types.Other||0,
    }));
  return (
    <ResponsiveContainer width="100%" height={isMobile ? 200 : 240}>
      <BarChart data={chartData} margin={{ top:5, right:5, left:-20, bottom:isMobile?40:35 }}>
        <XAxis dataKey="name" tick={{ fontSize:isMobile?8:9, fill:C.muted }} angle={-40} textAnchor="end" interval={0} />
        <YAxis tick={{ fontSize:10, fill:C.muted }} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill:"rgba(255,255,255,0.04)" }} />
        <Bar dataKey="Engineering"    stackId="a" fill={C.eng} />
        <Bar dataKey="Arts & Science" stackId="a" fill={C.arts} />
        <Bar dataKey="Polytechnic"    stackId="a" fill={C.poly} />
        <Bar dataKey="Other"          stackId="a" fill={C.other} radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function UniqueCampusesTable({ data }) {
  const rows = Object.entries(data.uniqueCampuses).sort((a,b)=>b[1]-a[1])
    .map(([dist,count])=>({dist,count,apps:data.dist[dist]||0}));
  const max = Math.max(...rows.map(r=>r.count),1);
  return (
    <div style={{ overflowY:"auto", maxHeight:260 }}>
      <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
        <thead>
          <tr>{["District","Campuses","Apps"].map(h=>(
            <th key={h} style={{ textAlign:"left", padding:"5px 6px", color:C.muted, fontWeight:600, fontSize:9, textTransform:"uppercase", letterSpacing:0.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>
          ))}</tr>
        </thead>
        <tbody>
          {rows.map((r,i)=>(
            <tr key={r.dist} style={{ background:i%2===0?"rgba(255,255,255,0.02)":"transparent" }}>
              <td style={{ padding:"5px 6px", color:C.text, fontWeight:500, fontSize:12 }}>{r.dist}</td>
              <td style={{ padding:"5px 6px" }}>
                <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                  <div style={{ height:4, width:Math.round((r.count/max)*50), background:C.accent, borderRadius:2 }}/>
                  <span style={{ color:C.text, fontWeight:700, fontSize:12 }}>{r.count}</span>
                </div>
              </td>
              <td style={{ padding:"5px 6px", color:C.muted, fontSize:12 }}>{r.apps}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DashboardPage({ data, isSelected, isMobile }) {
  const maleCount=data.gender?.Male||0, femaleCount=data.gender?.Female||0, genderTotal=maleCount+femaleCount;
  const grid1col = { display:"grid", gridTemplateColumns:"1fr", gap:12 };
  const grid2col = { display:"grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap:14 };
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

      {/* KPI cards — 2x2 on mobile, 4 in a row on desktop */}
      <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4,1fr)", gap:10 }}>
        <StatCard label="Applications" value={data.total.toLocaleString()} color={isSelected?"#34d399":C.accent}/>
        <StatCard label="Districts" value={Object.keys(data.dist).length} sub="Kerala"/>
        <StatCard label="Campuses" value={data.totalUniqueCampuses} sub="unique"/>
        <StatCard label="M:F Ratio" value={genderTotal>0?`${Math.round(maleCount/genderTotal*100)}:${Math.round(femaleCount/genderTotal*100)}`:"—"} sub="gender"/>
      </div>

      {/* District bar + Campuses table */}
      <div style={grid2col}>
        <Card><SectionTitle>Applications by District</SectionTitle><DistrictBar data={data} isMobile={isMobile}/></Card>
        <Card><SectionTitle>Unique Campuses by District</SectionTitle><UniqueCampusesTable data={data}/></Card>
      </div>

      {/* Type pie + Gender donut */}
      <div style={grid2col}>
        <Card><SectionTitle>College Type Split</SectionTitle><TypePieChart data={data} isMobile={isMobile}/></Card>
        <Card><SectionTitle>Gender Split</SectionTitle><GenderDonut data={data} isMobile={isMobile}/></Card>
      </div>

      {/* Type by district stacked bar */}
      <Card>
        <SectionTitle>College Type by District</SectionTitle>
        <div style={{ display:"flex", gap:12, marginBottom:8, flexWrap:"wrap" }}>
          {Object.entries(TYPE_COLORS).map(([k,v])=>(
            <div key={k} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10 }}>
              <div style={{ width:8, height:8, borderRadius:2, background:v }}/>
              <span style={{ color:C.muted }}>{k}</span>
            </div>
          ))}
        </div>
        <TypeByDistrictChart data={data} isMobile={isMobile}/>
      </Card>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const isMobile = useIsMobile();
  const [tab, setTab]                 = useState("selected");
  const [liveData, setLiveData]       = useState(SEED);
  const [isLive, setIsLive]           = useState(false);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const result = await fetchLiveData();
      setLiveData(result); setIsLive(true); setLastUpdated(new Date());
    } catch(e) { setError(e.message); }
    finally    { setLoading(false); }
  }, []);

  const data       = tab === "selected" ? liveData.selected : liveData.all;
  const isSelected = tab === "selected";
  const pad        = isMobile ? "0 12px" : "0 22px";

  return (
    <div style={{ background:C.bg, minHeight:"100vh", color:C.text, paddingBottom:40, fontFamily:"'Sora',sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet"/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} *{box-sizing:border-box} body{margin:0}`}</style>

      {/* ── Header ── */}
      <div style={{ background:C.card, borderBottom:`1px solid ${C.border}`, padding: isMobile ? "12px" : "13px 22px" }}>
        {/* Top row: logo + refresh */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom: isMobile ? 10 : 0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:30, height:30, borderRadius:8, background:"linear-gradient(135deg,#3b82f6,#06b6d4)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, flexShrink:0 }}>⚡</div>
            <div>
              <div style={{ fontSize: isMobile?13:16, fontWeight:800, letterSpacing:-0.5 }}>TinkerHub Campus 26–27</div>
              <div style={{ fontSize:9, color:C.muted, fontFamily:"'Space Mono',monospace" }}>Applications Dashboard</div>
            </div>
          </div>
          <button onClick={refresh} disabled={loading} style={{
            display:"flex", alignItems:"center", gap:5, padding: isMobile?"6px 12px":"7px 16px",
            borderRadius:9, border:`1px solid ${loading?C.border:"rgba(59,130,246,0.5)"}`,
            background:loading?"transparent":"rgba(59,130,246,0.12)",
            color:loading?C.muted:"#60a5fa",
            cursor:loading?"not-allowed":"pointer",
            fontFamily:"'Sora',sans-serif", fontWeight:600, fontSize: isMobile?12:13,
          }}>
            <span style={{ display:"inline-block", animation:loading?"spin 0.7s linear infinite":"none", fontSize:16, lineHeight:1 }}>↻</span>
            {loading?"…":"Refresh"}
          </button>
        </div>

        {/* Tab switcher — full width on mobile */}
        <div style={{ display:"flex", background:"#0f172a", borderRadius:10, padding:3, gap:3, border:`1px solid ${C.border}`, marginTop: isMobile?0:10, width: isMobile?"100%":"fit-content" }}>
          {[
            { key:"selected", label: isMobile?"✅ Selected":"✅ Selected for Camp", count:liveData.selected?.total },
            { key:"all",      label: isMobile?"📋 All":"📋 All Applications",  count:liveData.all?.total },
          ].map(t=>(
            <button key={t.key} onClick={()=>setTab(t.key)} style={{
              flex: isMobile?1:undefined,
              padding: isMobile?"8px 10px":"6px 14px", borderRadius:8, border:"none", cursor:"pointer",
              fontFamily:"'Sora',sans-serif", fontWeight:600, fontSize: isMobile?12:12,
              background:tab===t.key?(t.key==="selected"?"#059669":"#3b82f6"):"transparent",
              color:tab===t.key?"#fff":C.muted, transition:"all 0.2s", textAlign:"center",
            }}>
              {t.label} <span style={{ opacity:0.75, fontSize:10 }}>({t.count??'…'})</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Status bar ── */}
      <div style={{ padding:`8px ${isMobile?"12px":"22px"} 0`, display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
        <span style={{
          display:"inline-flex", alignItems:"center", gap:5,
          background:isSelected?"rgba(16,185,129,0.12)":"rgba(59,130,246,0.12)",
          color:isSelected?"#34d399":"#60a5fa",
          border:`1px solid ${isSelected?"rgba(16,185,129,0.3)":"rgba(59,130,246,0.3)"}`,
          borderRadius:100, padding:"3px 12px", fontSize: isMobile?11:12, fontWeight:600,
        }}>
          <span style={{ width:5, height:5, borderRadius:"50%", background:"currentColor" }}/>
          {isSelected?`${data.total} selected for camp`:`${data.total} total applications`}
        </span>
        <span style={{ fontSize:10, color:C.muted, fontFamily:"'Space Mono',monospace" }}>
          {isLive?`● Live · ${lastUpdated?.toLocaleTimeString()}`:"● Cached · tap Refresh for live"}
        </span>
      </div>

      {/* ── Error ── */}
      {error && !loading && (
        <div style={{ margin:`8px ${isMobile?"12px":"22px"} 0`, background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)", borderRadius:10, padding:"10px 14px", color:"#fca5a5", display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
          <span style={{ fontSize:12 }}>⚠️ Refresh failed — showing cached data.</span>
          <button onClick={refresh} style={{ padding:"4px 10px", borderRadius:6, border:"none", background:"rgba(239,68,68,0.2)", color:"#fca5a5", cursor:"pointer", fontSize:11, fontWeight:600 }}>Retry</button>
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div style={{ margin:`8px ${isMobile?"12px":"22px"} 0`, display:"flex", alignItems:"center", gap:8, color:C.muted, fontSize:12 }}>
          <div style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${C.border}`, borderTopColor:C.accent, animation:"spin 0.7s linear infinite" }}/>
          Fetching latest data from Airtable…
        </div>
      )}

      {/* ── Dashboard ── */}
      <div style={{ padding:`12px ${isMobile?"12px":"22px"} 0`, opacity:loading?0.5:1, transition:"opacity 0.3s" }}>
        <DashboardPage data={data} isSelected={isSelected} isMobile={isMobile}/>
      </div>
    </div>
  );
}
