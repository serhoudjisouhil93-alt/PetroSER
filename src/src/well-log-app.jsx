import { useState, useEffect, useRef } from "react";

const WELL_DATA = {
  name: "SOUHIL-1",
  field: "Hassi Messaoud Formation",
  location: "32°54'N, 6°04'E",
  td: 3450,
  kb: 218,
  operator: "Portfolio Demo",
};

function generateLogs() {
  const logs = [];
  for (let depth = 2800; depth <= 3400; depth += 2) {
    const t = (depth - 2800) / 600;
    const lithology =
      depth < 2950 ? "shale" : depth < 3100 ? "sandstone" : depth < 3200 ? "shale" : "sandstone";

    const gr =
      lithology === "shale"
        ? 85 + Math.sin(t * 12) * 18 + Math.random() * 12
        : 22 + Math.sin(t * 8) * 10 + Math.random() * 8;

    const rhob =
      lithology === "shale"
        ? 2.55 + Math.sin(t * 9) * 0.08 + Math.random() * 0.04
        : 2.25 + Math.sin(t * 6) * 0.12 + Math.random() * 0.05;

    const nphi =
      lithology === "shale"
        ? 0.32 + Math.sin(t * 10) * 0.06 + Math.random() * 0.03
        : 0.18 + Math.sin(t * 7) * 0.05 + Math.random() * 0.02;

    const rt =
      lithology === "sandstone" && depth > 3050 && depth < 3180
        ? 45 + Math.sin(t * 15) * 30 + Math.random() * 20
        : 4 + Math.sin(t * 11) * 2 + Math.random() * 1.5;

    const sw = rt > 20 ? Math.max(0.15, 0.9 / Math.sqrt(rt / 5)) : 1.0;

    logs.push({ depth, gr, rhob, nphi, rt, sw, lithology });
  }
  return logs;
}

const LOGS_DATA = generateLogs();

function normalize(val, min, max) {
  return Math.min(1, Math.max(0, (val - min) / (max - min)));
}

function TrackHeader({ title, unit, color, min, max }) {
  return (
    <div style={{
      borderBottom: "1px solid #1e3a2f",
      padding: "6px 4px",
      textAlign: "center",
      minHeight: 60,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 2,
    }}>
      <div style={{ color, fontSize: 11, fontFamily: "'Courier Prime', monospace", fontWeight: 700, letterSpacing: 1 }}>{title}</div>
      <div style={{ color: "#4a7c6a", fontSize: 9, fontFamily: "'Courier Prime', monospace" }}>{unit}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8, color: "#2d5a47", fontFamily: "'Courier Prime', monospace", marginTop: 2 }}>
        <span>{min}</span><span>{max}</span>
      </div>
    </div>
  );
}

function LogTrack({ data, accessor, min, max, color, width = 100, fill = false, log10 = false }) {
  const height = data.length * 2;
  const points = data.map((d, i) => {
    const val = accessor(d);
    const x = log10
      ? normalize(Math.log10(Math.max(0.1, val)), Math.log10(min), Math.log10(max)) * width
      : normalize(val, min, max) * width;
    const y = i * 2;
    return `${x},${y}`;
  });

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"}${p}`).join(" ");
  const fillPath = fill
    ? `M0,0 ${pathD} L${width},${height} L0,${height} Z`
    : null;

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      {fill && <path d={fillPath} fill={color} fillOpacity={0.15} />}
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={1.2} />
    </svg>
  );
}

function LithologyTrack({ data, width = 40 }) {
  const height = data.length * 2;
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      {data.map((d, i) => (
        <rect
          key={i}
          x={0}
          y={i * 2}
          width={width}
          height={2.5}
          fill={d.lithology === "sandstone" ? "#c8a84b" : "#4a6fa5"}
          fillOpacity={d.lithology === "sandstone" ? 0.7 : 0.5}
        />
      ))}
    </svg>
  );
}

function DepthTrack({ data, width = 50 }) {
  const height = data.length * 2;
  const ticks = [];
  for (let d = 2800; d <= 3400; d += 50) {
    const i = (d - 2800) / 2;
    if (i < data.length) {
      ticks.push({ y: i * 2, label: d });
    }
  }
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      {ticks.map((t) => (
        <g key={t.label}>
          <line x1={width - 8} y1={t.y} x2={width} y2={t.y} stroke="#1e3a2f" strokeWidth={1} />
          <text x={width - 10} y={t.y + 3} textAnchor="end" fill="#2d5a47" fontSize={8} fontFamily="'Courier Prime', monospace">{t.label}</text>
        </g>
      ))}
    </svg>
  );
}

function ZoneBadge({ label, color }) {
  return (
    <span style={{
      background: color + "22",
      border: `1px solid ${color}55`,
      color,
      fontSize: 10,
      padding: "2px 8px",
      borderRadius: 2,
      fontFamily: "'Courier Prime', monospace",
      letterSpacing: 1,
    }}>{label}</span>
  );
}

function StatCard({ label, value, unit, color }) {
  return (
    <div style={{
      background: "#050e0a",
      border: "1px solid #0d2a1c",
      padding: "12px 16px",
      borderRadius: 3,
      flex: 1,
      minWidth: 120,
    }}>
      <div style={{ color: "#2d5a47", fontSize: 9, letterSpacing: 2, fontFamily: "'Courier Prime', monospace", marginBottom: 4 }}>{label}</div>
      <div style={{ color, fontSize: 22, fontFamily: "'Courier Prime', monospace", fontWeight: 700 }}>{value}</div>
      <div style={{ color: "#1e3a2f", fontSize: 9, fontFamily: "'Courier Prime', monospace" }}>{unit}</div>
    </div>
  );
}

export default function App() {
  const [hoverDepth, setHoverDepth] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [animIn, setAnimIn] = useState(false);
  const tracksRef = useRef(null);

  useEffect(() => {
    setTimeout(() => setAnimIn(true), 100);
  }, []);

  const hoveredLog = hoverDepth
    ? LOGS_DATA.find((d) => Math.abs(d.depth - hoverDepth) < 3)
    : null;

  const reservoirZones = [
    { name: "ZONE A", top: 3050, base: 3180, sw: "0.22", porosity: "18%", color: "#c8a84b" },
    { name: "ZONE B", top: 3240, base: 3320, sw: "0.31", porosity: "14%", color: "#5db88a" },
  ];

  function handleMouseMove(e) {
    if (!tracksRef.current) return;
    const rect = tracksRef.current.getBoundingClientRect();
    const relY = e.clientY - rect.top + tracksRef.current.scrollTop;
    const depth = Math.round(2800 + relY / 2);
    setHoverDepth(Math.min(3400, Math.max(2800, depth)));
  }

  const trackContainerStyle = {
    display: "flex",
    gap: 0,
    cursor: "crosshair",
    position: "relative",
    overflow: "hidden",
  };

  const hoverLine = hoverDepth ? ((hoverDepth - 2800) / 2) : null;

  return (
    <div style={{
      background: "#020a06",
      minHeight: "100vh",
      color: "#8ecfb0",
      fontFamily: "'Courier Prime', monospace",
      padding: 0,
      opacity: animIn ? 1 : 0,
      transition: "opacity 0.8s ease",
    }}>
      {/* Top bar */}
      <div style={{
        borderBottom: "1px solid #1a1a1a",
        padding: "16px 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#080808",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          <span style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: 36,
            color: "#b0b0b0",
            textShadow: "2px 2px 6px #000, 0 0 2px #555",
            letterSpacing: 2,
            lineHeight: 1,
          }}>Petro</span>
          <span style={{
            fontFamily: "'Bebas Neue', sans-serif",
            fontSize: 36,
            background: "linear-gradient(135deg, #999 0%, #fff 30%, #777 50%, #eee 70%, #aaa 100%)",
            backgroundSize: "200% auto",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            animation: "shimmer 3s linear infinite",
            letterSpacing: 2,
            lineHeight: 1,
          }}>SER</span>
          <span style={{
            fontFamily: "'Courier Prime', monospace",
            fontSize: 9,
            color: "#444",
            marginLeft: 8,
            alignSelf: "flex-end",
            marginBottom: 5,
            letterSpacing: 1,
          }}>by SERHOUDJI</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 7, height: 7, borderRadius: "50%",
              background: "#00ff88",
              boxShadow: "0 0 8px #00ff88",
              animation: "pulse 2s infinite",
            }} />
            <span style={{ color: "#2d5a47", fontSize: 10, letterSpacing: 2, fontFamily: "'Courier Prime', monospace" }}>LIVE · WELL LOG ANALYSIS</span>
          </div>
          <div style={{ color: "#222", fontSize: 10, letterSpacing: 2, fontFamily: "'Courier Prime', monospace" }}>
            PETROLEUM GEOLOGY PORTFOLIO
          </div>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&family=Share+Tech+Mono&family=Bebas+Neue&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes shimmer { 0%{background-position:200% center} 100%{background-position:-200% center} }
        @keyframes scanline { 0%{top:0} 100%{top:100%} }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #020a06; }
        ::-webkit-scrollbar-thumb { background: #1a1a1a; }
      `}</style>

      <div style={{ padding: "24px 32px", display: "flex", flexDirection: "column", gap: 24 }}>

        {/* Well header */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
          gap: 12, borderBottom: "1px solid #0d2a1c", paddingBottom: 24
        }}>
          <div>
            <div style={{ color: "#1e3a2f", fontSize: 9, letterSpacing: 3, marginBottom: 4 }}>WELL NAME</div>
            <div style={{ color: "#00ff88", fontSize: 28, letterSpacing: 4, fontWeight: 700 }}>{WELL_DATA.name}</div>
            <div style={{ color: "#2d5a47", fontSize: 10, marginTop: 4 }}>{WELL_DATA.field}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
            {[
              ["LOCATION", WELL_DATA.location],
              ["TOTAL DEPTH", `${WELL_DATA.td} m MD`],
              ["KB ELEVATION", `${WELL_DATA.kb} m`],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                <span style={{ color: "#1e3a2f", fontSize: 9, letterSpacing: 2, minWidth: 100 }}>{k}</span>
                <span style={{ color: "#5db88a", fontSize: 11 }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <ZoneBadge label="SANDSTONE RES." color="#c8a84b" />
            <ZoneBadge label="HC SHOWS" color="#00ff88" />
            <ZoneBadge label="TRIASSIC" color="#5db88a" />
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <StatCard label="NET PAY" value="87" unit="meters" color="#00ff88" />
          <StatCard label="AVG POROSITY" value="16.4" unit="%" color="#5db88a" />
          <StatCard label="AVG Sw" value="0.26" unit="fraction" color="#c8a84b" />
          <StatCard label="PERM (est.)" value="≈45" unit="mD" color="#8ecfb0" />
          <StatCard label="GR CUTOFF" value="45" unit="API" color="#4a6fa5" />
        </div>

        {/* Main log viewer */}
        <div style={{ display: "flex", gap: 20 }}>

          {/* Log tracks */}
          <div style={{ flex: 1, border: "1px solid #0d2a1c", borderRadius: 2, overflow: "hidden" }}>
            {/* Track headers */}
            <div style={{ display: "flex", background: "#030e08", borderBottom: "1px solid #0d2a1c" }}>
              <div style={{ width: 50, borderRight: "1px solid #0d2a1c" }}>
                <div style={{ padding: "6px 4px", textAlign: "center", color: "#1e3a2f", fontSize: 10 }}>DEPTH<br />m MD</div>
              </div>
              <div style={{ width: 40, borderRight: "1px solid #0d2a1c" }}>
                <TrackHeader title="LITH" unit="" color="#8ecfb0" min="" max="" />
              </div>
              <div style={{ flex: 1, borderRight: "1px solid #0d2a1c" }}>
                <TrackHeader title="GR" unit="API" color="#5db88a" min="0" max="150" />
              </div>
              <div style={{ flex: 1, borderRight: "1px solid #0d2a1c" }}>
                <TrackHeader title="RHOB" unit="g/cc" color="#c8a84b" min="2.0" max="2.8" />
              </div>
              <div style={{ flex: 1, borderRight: "1px solid #0d2a1c" }}>
                <TrackHeader title="NPHI" unit="v/v" color="#4a6fa5" min="0.5" max="0.0" />
              </div>
              <div style={{ flex: 1, borderRight: "1px solid #0d2a1c" }}>
                <TrackHeader title="RT" unit="Ω·m" color="#e06c3a" min="0.2" max="200" />
              </div>
              <div style={{ flex: 1 }}>
                <TrackHeader title="Sw" unit="frac" color="#00ff88" min="0" max="1" />
              </div>
            </div>

            {/* Scrollable tracks */}
            <div
              ref={tracksRef}
              style={{ overflowY: "auto", maxHeight: 500, position: "relative" }}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoverDepth(null)}
            >
              <div style={trackContainerStyle}>
                {/* Depth */}
                <div style={{ width: 50, borderRight: "1px solid #0d2a1c", background: "#030e08" }}>
                  <DepthTrack data={LOGS_DATA} width={50} />
                </div>
                {/* Lithology */}
                <div style={{ width: 40, borderRight: "1px solid #0d2a1c" }}>
                  <LithologyTrack data={LOGS_DATA} width={40} />
                </div>
                {/* GR */}
                <div style={{ flex: 1, borderRight: "1px solid #0d2a1c", minWidth: 80 }}>
                  <LogTrack data={LOGS_DATA} accessor={d => d.gr} min={0} max={150} color="#5db88a" fill={true} width={100} />
                </div>
                {/* RHOB */}
                <div style={{ flex: 1, borderRight: "1px solid #0d2a1c", minWidth: 80 }}>
                  <LogTrack data={LOGS_DATA} accessor={d => d.rhob} min={2.0} max={2.8} color="#c8a84b" fill={false} width={100} />
                </div>
                {/* NPHI */}
                <div style={{ flex: 1, borderRight: "1px solid #0d2a1c", minWidth: 80 }}>
                  <LogTrack data={LOGS_DATA} accessor={d => d.nphi} min={0.5} max={0} color="#4a6fa5" fill={false} width={100} />
                </div>
                {/* RT log10 */}
                <div style={{ flex: 1, borderRight: "1px solid #0d2a1c", minWidth: 80 }}>
                  <LogTrack data={LOGS_DATA} accessor={d => d.rt} min={0.2} max={200} color="#e06c3a" fill={false} width={100} log10={true} />
                </div>
                {/* Sw */}
                <div style={{ flex: 1, minWidth: 80, position: "relative" }}>
                  <LogTrack data={LOGS_DATA} accessor={d => d.sw} min={0} max={1} color="#00ff88" fill={true} width={100} />
                  {/* Reservoir zone highlights */}
                  {reservoirZones.map((z) => {
                    const topY = (z.top - 2800) / 2;
                    const h = (z.base - z.top) / 2;
                    return (
                      <div key={z.name} style={{
                        position: "absolute", left: 0, top: topY, width: "100%", height: h,
                        background: z.color + "15", borderTop: `1px solid ${z.color}55`,
                        borderBottom: `1px solid ${z.color}55`, pointerEvents: "none"
                      }} />
                    );
                  })}
                </div>

                {/* Crosshair */}
                {hoverLine !== null && (
                  <div style={{
                    position: "absolute", left: 0, top: hoverLine,
                    width: "100%", height: 1,
                    background: "#00ff8860",
                    pointerEvents: "none",
                    zIndex: 10,
                  }} />
                )}
              </div>
            </div>
          </div>

          {/* Side panel */}
          <div style={{ width: 200, display: "flex", flexDirection: "column", gap: 12 }}>

            {/* Hover readout */}
            <div style={{
              border: "1px solid #0d2a1c", background: "#030e08",
              padding: 14, borderRadius: 2, minHeight: 160,
            }}>
              <div style={{ color: "#1e3a2f", fontSize: 9, letterSpacing: 2, marginBottom: 10 }}>DEPTH READOUT</div>
              {hoveredLog ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ color: "#00ff88", fontSize: 16, letterSpacing: 2, marginBottom: 4 }}>{hoveredLog.depth} m</div>
                  {[
                    ["GR", hoveredLog.gr.toFixed(1), "API", "#5db88a"],
                    ["RHOB", hoveredLog.rhob.toFixed(3), "g/cc", "#c8a84b"],
                    ["NPHI", hoveredLog.nphi.toFixed(3), "v/v", "#4a6fa5"],
                    ["RT", hoveredLog.rt.toFixed(2), "Ω·m", "#e06c3a"],
                    ["Sw", hoveredLog.sw.toFixed(3), "", "#00ff88"],
                  ].map(([k, v, u, c]) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <span style={{ color: "#2d5a47", fontSize: 9 }}>{k}</span>
                      <span style={{ color: c, fontSize: 11, fontWeight: 700 }}>{v} <span style={{ color: "#1e3a2f", fontSize: 8 }}>{u}</span></span>
                    </div>
                  ))}
                  <div style={{
                    marginTop: 6, fontSize: 9,
                    color: hoveredLog.lithology === "sandstone" ? "#c8a84b" : "#4a6fa5",
                    letterSpacing: 1, textTransform: "uppercase"
                  }}>{hoveredLog.lithology}</div>
                </div>
              ) : (
                <div style={{ color: "#1e3a2f", fontSize: 10, marginTop: 10 }}>Hover over<br />log tracks</div>
              )}
            </div>

            {/* Reservoir zones */}
            <div style={{ border: "1px solid #0d2a1c", background: "#030e08", padding: 14, borderRadius: 2 }}>
              <div style={{ color: "#1e3a2f", fontSize: 9, letterSpacing: 2, marginBottom: 10 }}>RESERVOIR ZONES</div>
              {reservoirZones.map((z) => (
                <div
                  key={z.name}
                  onClick={() => setSelectedZone(selectedZone?.name === z.name ? null : z)}
                  style={{
                    border: `1px solid ${selectedZone?.name === z.name ? z.color : z.color + "33"}`,
                    background: selectedZone?.name === z.name ? z.color + "15" : "transparent",
                    padding: "8px 10px", marginBottom: 8, borderRadius: 2, cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ color: z.color, fontSize: 10, letterSpacing: 1, marginBottom: 4 }}>{z.name}</div>
                  <div style={{ color: "#2d5a47", fontSize: 9 }}>{z.top}–{z.base} m</div>
                  {selectedZone?.name === z.name && (
                    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 3 }}>
                      <div style={{ color: "#4a7c6a", fontSize: 9 }}>Sw: <span style={{ color: "#00ff88" }}>{z.sw}</span></div>
                      <div style={{ color: "#4a7c6a", fontSize: 9 }}>φ: <span style={{ color: "#00ff88" }}>{z.porosity}</span></div>
                      <div style={{ color: "#4a7c6a", fontSize: 9 }}>Net: <span style={{ color: "#00ff88" }}>{z.base - z.top} m</span></div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div style={{ border: "1px solid #0d2a1c", background: "#030e08", padding: 14, borderRadius: 2 }}>
              <div style={{ color: "#1e3a2f", fontSize: 9, letterSpacing: 2, marginBottom: 10 }}>LITHOLOGY KEY</div>
              {[
                ["Sandstone", "#c8a84b"],
                ["Shale", "#4a6fa5"],
              ].map(([name, c]) => (
                <div key={name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 16, height: 10, background: c, opacity: 0.7 }} />
                  <span style={{ color: "#4a7c6a", fontSize: 9 }}>{name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          borderTop: "1px solid #0d2a1c", paddingTop: 16,
          display: "flex", justifyContent: "space-between",
          color: "#1e3a2f", fontSize: 9, letterSpacing: 2,
        }}>
          <span>PETROSER · PETROLEUM GEOLOGY DATA ANALYTICS</span>
          <span>SYNTHETIC DATA · EDUCATIONAL PURPOSE</span>
          <span>BY SERHOUDJI © 2026</span>
        </div>
      </div>
    </div>
  );
}
