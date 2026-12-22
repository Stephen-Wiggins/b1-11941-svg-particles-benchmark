import { useEffect, useMemo, useRef, useState } from "react";
import { ForceMode, getPhaseMeta, simulateParticles } from "./particles";

const BOOKMARKS = [
  { t: 0.0, name: "Emission" },
  { t: 2.0, name: "Acceleration" },
  { t: 4.0, name: "Resonance" },
  { t: 6.0, name: "Dispersion" },
  { t: 8.0, name: "Equilibrium" },
];

const HOTSPOTS = {
  emitter: {
    id: "emitter",
    title: "Emitter Core · 中心相干发射极",
    detail: "以 Mulberry32 固定随机种子注入初始角动量，保证同种子分时刻轨线完全可复现。",
  },
  resonator: {
    id: "resonator",
    title: "Resonator Ring · 外环谐振捕获带",
    detail: "在 4.0s–6.0s 谐振窗口聚焦粒子能量密度，支持 Vortex / Attractor / Wave 三态切换。",
  },
};

export function App() {
  const [seed, setSeed] = useState<number>(42);
  const [mode, setMode] = useState<ForceMode>("Vortex");
  const [count, setCount] = useState<number>(48);
  const [timeSec, setTimeSec] = useState<number>(4.0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [selectedHotspot, setSelectedHotspot] = useState<"emitter" | "resonator">("emitter");
  const [layers, setLayers] = useState({ grid: true, trails: true, halo: true });
  const [exportStatus, setExportStatus] = useState<string>("");
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const timer = window.setInterval(() => {
      setTimeSec((cur) => {
        const next = Number((cur + 0.2 * speed).toFixed(1));
        if (next >= 8.0) {
          setPlaying(false);
          return 8.0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing, speed, reducedMotion]);

  const particles = useMemo(() => simulateParticles(seed, count, mode, timeSec), [seed, count, mode, timeSec]);
  const phase = useMemo(() => getPhaseMeta(timeSec), [timeSec]);
  const avgEnergy = useMemo(
    () => (particles.reduce((a, p) => a + p.energyMj, 0) / Math.max(particles.length, 1)).toFixed(1),
    [particles],
  );
  const activeLayerCount = Object.values(layers).filter(Boolean).length;

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const wrapped = `<!-- AetherField Particle Snapshot | SEED=${seed} | MODE=${mode} | PHASE=${phase.tag} | TIME=${timeSec.toFixed(1)}s -->\n${xml}`;
    const blob = new Blob([wrapped], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aetherfield-seed${seed}-${timeSec.toFixed(1)}s.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setExportStatus(`已导出矢量快照：aetherfield-seed${seed}-${timeSec.toFixed(1)}s.svg`);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }} data-reduced-motion={reducedMotion ? "true" : "false"}>
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <div style={{ fontSize: 17, fontWeight: 800 }}>AetherField · 确定性 SVG 粒子力场实验室</div>
            <div style={{ fontSize: 12, color: "#94A3B8" }}>Deterministic Seeded PRNG Particle Visualizer (Pure SVG)</div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              data-testid="reduced-motion-btn"
              className={`btn ${reducedMotion ? "active" : ""}`}
              onClick={() => {
                setReducedMotion((v) => !v);
                setPlaying(false);
              }}
            >
              Reduced Motion: {reducedMotion ? "ON" : "OFF"}
            </button>
            <button type="button" data-testid="export-svg-btn" className="btn-primary" onClick={handleExportSvg}>
              导出当前帧 .svg
            </button>
          </div>
        </div>
      </header>

      <main className="main-grid">
        <section className="card">
          <div className="stage-wrap">
            <div className="hud-overlay">
              <span data-testid="hud-time">t={timeSec.toFixed(1)}s / 8.0s</span>
              <span data-testid="hud-phase">Phase: {phase.label} ({phase.pct}%)</span>
              <span data-testid="hud-energy">Avg Energy: {avgEnergy} mJ</span>
              <span data-testid="hud-layers">Layers: {activeLayerCount} / 3</span>
            </div>

            <svg
              ref={svgRef}
              id="particle-stage-svg"
              viewBox="0 0 860 440"
              style={{ width: "100%", height: "auto", display: "block" }}
            >
              <rect width="860" height="440" fill="#060D1A" />

              {layers.grid && (
                <g data-layer="grid" opacity="0.35">
                  {[120, 240, 360, 480, 600, 740].map((gx) => (
                    <line key={gx} x1={gx} y1="20" x2={gx} y2="420" stroke="#334155" strokeDasharray="4 6" />
                  ))}
                  {[90, 175, 265, 350].map((gy) => (
                    <line key={gy} x1="20" y1={gy} x2="840" y2={gy} stroke="#334155" strokeDasharray="4 6" />
                  ))}
                </g>
              )}

              {layers.halo && (
                <g data-layer="halo">
                  <circle cx="430" cy="220" r="160" fill="none" stroke="#0D9488" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.55" />
                  <circle cx="430" cy="220" r="95" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.5" />
                </g>
              )}

              {layers.trails && (
                <g data-layer="trails">
                  {particles.map((p) => (
                    <line
                      key={`tr-${p.id}`}
                      x1={p.prevX}
                      y1={p.prevY}
                      x2={p.x}
                      y2={p.y}
                      stroke={p.color}
                      strokeWidth="1.8"
                      opacity="0.55"
                    />
                  ))}
                </g>
              )}

              <g data-layer="particles">
                {particles.map((p) => (
                  <circle
                    key={p.id}
                    data-particle-id={p.id}
                    cx={p.x}
                    cy={p.y}
                    r={p.radius}
                    fill={p.color}
                  />
                ))}
              </g>

              {/* Hotspots */}
              <g data-hotspot="emitter" style={{ cursor: "pointer" }} onClick={() => setSelectedHotspot("emitter")}>
                <circle cx="430" cy="220" r="16" fill="#0D9488" opacity="0.85" stroke="#CCFBF1" strokeWidth="2" />
                <text x="430" y="252" textAnchor="middle" fill="#99F6E4" fontSize="11" fontFamily="monospace">Emitter Core</text>
              </g>
              <g data-hotspot="resonator" style={{ cursor: "pointer" }} onClick={() => setSelectedHotspot("resonator")}>
                <circle cx="670" cy="145" r="12" fill="#A855F7" opacity="0.85" stroke="#F3E8FF" strokeWidth="2" />
                <text x="670" y="172" textAnchor="middle" fill="#E9D5FF" fontSize="11" fontFamily="monospace">Resonator</text>
              </g>
            </svg>
          </div>

          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <button
                type="button"
                data-testid="play-btn"
                className="btn-primary"
                disabled={reducedMotion}
                onClick={() => {
                  if (timeSec >= 8.0) setTimeSec(0.0);
                  setPlaying((p) => !p);
                }}
              >
                {playing ? "暂停" : "播放"}
              </button>
              <button
                type="button"
                data-testid="reset-btn"
                className="btn"
                onClick={() => {
                  setPlaying(false);
                  setTimeSec(0.0);
                }}
              >
                重置 0.0s
              </button>
              {[0.5, 1, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  data-speed-btn={sp}
                  className={`btn ${speed === sp ? "active" : ""}`}
                  onClick={() => setSpeed(sp)}
                >
                  {sp}x
                </button>
              ))}
            </div>

            <input
              id="timeline-scrubber"
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={timeSec}
              onChange={(e) => {
                setPlaying(false);
                setTimeSec(Number(e.target.value));
              }}
              style={{ width: "100%", accentColor: "#0D9488" }}
            />

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {BOOKMARKS.map((bm) => (
                <button
                  key={bm.name}
                  type="button"
                  data-phase-bookmark={bm.name}
                  className={`btn ${Math.abs(timeSec - bm.t) < 0.25 ? "active" : ""}`}
                  onClick={() => {
                    setPlaying(false);
                    setTimeSec(bm.t);
                  }}
                >
                  {bm.t.toFixed(1)}s {bm.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="card">
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>确定性参数与图层控制器</h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>固定随机种子 (Seeded PRNG)</div>
              <div style={{ display: "flex", gap: 6 }}>
                {[42, 108, 777].map((sd) => (
                  <button
                    key={sd}
                    type="button"
                    data-seed-btn={sd}
                    className={`btn ${seed === sd ? "active" : ""}`}
                    onClick={() => setSeed(sd)}
                  >
                    Seed #{sd}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>力场动力学模式</div>
              <div style={{ display: "flex", gap: 6 }}>
                {(["Vortex", "Attractor", "Wave"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-mode-btn={m}
                    className={`btn ${mode === m ? "active" : ""}`}
                    onClick={() => setMode(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>活跃粒子数量</div>
              <div style={{ display: "flex", gap: 6 }}>
                {[24, 48, 72].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    data-count-btn={cnt}
                    className={`btn ${count === cnt ? "active" : ""}`}
                    onClick={() => setCount(cnt)}
                  >
                    {cnt} 粒子
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>SVG &lt;g&gt; 分层显隐</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  data-layer-toggle="grid"
                  className={`btn ${layers.grid ? "active" : ""}`}
                  onClick={() => setLayers((l) => ({ ...l, grid: !l.grid }))}
                >
                  Vector Grid
                </button>
                <button
                  type="button"
                  data-layer-toggle="trails"
                  className={`btn ${layers.trails ? "active" : ""}`}
                  onClick={() => setLayers((l) => ({ ...l, trails: !l.trails }))}
                >
                  Trails
                </button>
                <button
                  type="button"
                  data-layer-toggle="halo"
                  className={`btn ${layers.halo ? "active" : ""}`}
                  onClick={() => setLayers((l) => ({ ...l, halo: !l.halo }))}
                >
                  Halo Glow
                </button>
              </div>
            </div>
          </div>

          <div className="inspector-box" data-testid="inspector-card">
            <div style={{ fontSize: 12, color: "#0D9488", fontWeight: 800 }}>STAGE INSPECTOR</div>
            <div data-testid="inspector-title" style={{ fontSize: 15, fontWeight: 800, margin: "4px 0" }}>
              {HOTSPOTS[selectedHotspot].title}
            </div>
            <p style={{ fontSize: 13, color: "#475569", margin: 0 }}>{HOTSPOTS[selectedHotspot].detail}</p>
          </div>

          {exportStatus && (
            <div data-testid="export-status" style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: "#0D9488" }}>
              {exportStatus}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
