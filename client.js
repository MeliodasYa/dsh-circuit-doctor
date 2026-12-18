/**
 * dsh-circuit-doctor — Browser UI (Apple HIG Circuit Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-circuit-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-circuit-doctor-panel";
    const SIDE_ID = "dsh-circuit-doctor-side";
    const API_BASE = "/dsh-circuit-doctor/api";
    const STYLE_ID = "dsh-circuit-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Circuit Doctor",
        "subtitle": "Unbounded 5xx Retry · No Breaker · No Bulkhead · No Fallback · Half-Open Stampede",
        "auditTab": "Cascade Risks",
        "guardTab": "Breaker Gen",
        "hits": "Cascade Risks",
        "scanBtn": "Audit Resilience",
        "genBtn": "Generate Breaker",
        "noScan": "Click Audit Resilience to prevent cascading outages, retry storms, and exhausted pools.",
        "cleanMsg": "Upstream calls enforce bounded retries, circuit breakers, and bulkhead limits."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Circuit Doctor 熔断与舱壁诊断",
        "subtitle": "无限重试雪崩 · 缺熔断快失败 · 缺并发舱壁 · 缺降级兜底 · 半开试探风暴",
        "auditTab": "级联雪崩风险",
        "guardTab": "熔断状态机生成",
        "hits": "雪崩风险",
        "scanBtn": "审计韧性策略",
        "genBtn": "生成熔断器代码",
        "noScan": "点击「审计韧性策略」，抓出下游抖动引发的无限重试和全站级联雪崩隐患。",
        "cleanMsg": "上游调用已具备重试封顶、熔断状态机与并发舱壁隔离！"
      }
    };

    const CSS = `
.cb-root { --cb-bg:#f5f5f7; --cb-surface:#ffffff; --cb-glass:rgba(255,255,255,0.78); --cb-fill:rgba(118,118,128,0.12); --cb-border:rgba(60,60,67,0.12); --cb-text:#1d1d1f; --cb-text-2:rgba(29,29,31,0.68); --cb-blue:#0071e3; --cb-green:#248a3d; --cb-red:#d70015; --cb-red-tint:rgba(255,59,48,0.14); --cb-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --cb-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--cb-font); color:var(--cb-text); background:var(--cb-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .cb-root,[data-theme="dark"] .cb-root,[data-color-mode="dark"] .cb-root { --cb-bg:#000000; --cb-surface:#1c1c1e; --cb-glass:rgba(28,28,30,0.78); --cb-fill:rgba(118,118,128,0.24); --cb-border:rgba(255,255,255,0.12); --cb-text:#f5f5f7; --cb-text-2:rgba(245,245,247,0.70); --cb-blue:#0a84ff; --cb-green:#30d158; --cb-red:#ff453a; --cb-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .cb-root { --cb-bg:#000000; --cb-surface:#1c1c1e; --cb-glass:rgba(28,28,30,0.78); --cb-fill:rgba(118,118,128,0.24); --cb-border:rgba(255,255,255,0.12); --cb-text:#f5f5f7; --cb-text-2:rgba(245,245,247,0.70); --cb-blue:#0a84ff; --cb-green:#30d158; --cb-red:#ff453a; --cb-red-tint:rgba(255,69,58,0.18); } }
.cb-num { font-variant-numeric:tabular-nums; }
.cb-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--cb-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--cb-border); flex-wrap:wrap; }
.cb-seg { display:inline-flex; padding:2px; gap:2px; background:var(--cb-fill); border-radius:10px; }
.cb-seg button { border:0; background:transparent; color:var(--cb-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.cb-seg button[aria-selected="true"] { background:var(--cb-surface); color:var(--cb-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.cb-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--cb-fill); color:var(--cb-text); }
.cb-btn-primary { background:var(--cb-blue); color:#fff; }
.cb-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.cb-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.cb-card { background:var(--cb-surface); border:1px solid var(--cb-border); border-radius:14px; padding:13px 15px; }
.cb-kpi-label { font-size:11px; color:var(--cb-text-2); font-weight:500; }
.cb-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.cb-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--cb-border); background:var(--cb-fill); cursor:pointer; }
.cb-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.cb-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--cb-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--cb-text); font-family:var(--cb-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 12L8 12L11 6L13 18L16 12L20 12" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "cb-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("failureThreshold=5 cooldownMs=15000 maxConcurrent=10");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "cb-root" },
        h("div", { className: "cb-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--cb-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "cb-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "cb-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "cb-btn cb-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "cb-body" },
          h("div", { className: "cb-bento cb-num" },
            h("div", { className: "cb-card" }, h("div", { className: "cb-kpi-label" }, t.filesScanned), h("div", { className: "cb-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "cb-card" }, h("div", { className: "cb-kpi-label" }, t.hits), h("div", { className: "cb-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--cb-red)" : "var(--cb-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "cb-card" }, h("div", { className: "cb-kpi-label" }, t.critical), h("div", { className: "cb-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--cb-red)" : "var(--cb-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "cb-card" }, h("div", { className: "cb-kpi-label" }, t.liveAlerts), h("div", { className: "cb-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "cb-card", style: { color: "var(--cb-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "cb-card", style: { color: "var(--cb-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "cb-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--cb-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "cb-badge", style: { background: "var(--cb-red-tint)", color: "var(--cb-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--cb-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--cb-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "cb-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "cb-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "cb-btn cb-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--cb-mono)", fontSize: 11.5, background: "var(--cb-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "cb-pill cb-num", onClick, title: "Open Circuit Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `BREAKER · ${c} risks` : "BREAKER · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 122, label: () => "Circuit Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Circuit Doctor",
          guide: [{ id: "cbguide", order: 112, title: () => "Circuit Doctor", description: () => "Circuit Breaker, Bulkhead & Load-Shedding Auditor" }],
        }), "dsh-circuit-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-circuit-doctor-hdr", order: 94 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
