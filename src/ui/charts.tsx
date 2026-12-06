/**
 * Small single-series charts (SVG/HTML, no library). Specs: marks no thicker than 24px with a 4px rounded
 * data end, hairline grid, text in text colours (never the series colour), a hover/focus tooltip on every
 * mark, and a table view of the same numbers so nothing depends on colour or hover.
 */
import { useState, type ReactNode } from 'react';

export interface Datum { label: string; value: number; tip?: string }
const niceMax = (v: number) => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

function TableView({ head, rows }: { head: [string, string]; rows: Datum[] }) {
  return (
    <details className="small" style={{ marginTop: 6 }}>
      <summary className="muted" style={{ cursor: 'pointer' }}>Show as table</summary>
      <table className="table"><thead><tr><th>{head[0]}</th><th>{head[1]}</th></tr></thead><tbody>{rows.map((r, i) => <tr key={i}><td>{r.label}</td><td>{r.tip ?? r.value}</td></tr>)}</tbody></table>
    </details>
  );
}

/** Columns over an ordered axis (for example minutes per day). */
export function Columns({ data, unit, head, height = 150, labelEvery = 1 }: { data: Datum[]; unit: string; head: [string, string]; height?: number; labelEvery?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const W = 560, padL = 34, padB = 20, padT = 8, plotH = height - padB - padT, band = (W - padL) / Math.max(1, data.length), bw = Math.min(24, band - 2);
  const y = (v: number) => padT + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" role="img" aria-label={`${head[1]} by ${head[0]}`} style={{ display: 'block', overflow: 'visible' }}>
        {ticks.map((t) => <g key={t}><line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} /><text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize={10} fill="var(--muted)">{Math.round(t)}</text></g>)}
        {data.map((d, i) => {
          const x = padL + i * band + (band - bw) / 2, h = Math.max(0, y(0) - y(d.value)), r = Math.min(4, h);
          return (
            <g key={i} tabIndex={0} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} aria-label={`${d.label}: ${d.tip ?? `${d.value} ${unit}`}`} style={{ outline: 'none' }}>
              <rect x={padL + i * band} y={padT} width={band} height={plotH} fill="transparent" />
              {h > 0 && <path d={`M${x},${y(0)} V${y(d.value) + r} Q${x},${y(d.value)} ${x + r},${y(d.value)} H${x + bw - r} Q${x + bw},${y(d.value)} ${x + bw},${y(d.value) + r} V${y(0)} Z`} fill="var(--accent)" opacity={hover === null || hover === i ? 1 : 0.55} />}
              {i % labelEvery === 0 && <text x={padL + i * band + band / 2} y={height - 5} textAnchor="middle" fontSize={10} fill="var(--muted)">{d.label}</text>}
            </g>
          );
        })}
      </svg>
      {hover !== null && <div className="chart-tip" style={{ left: `${((padL + hover * band + band / 2) / W) * 100}%` }}><b>{data[hover].tip ?? `${data[hover].value} ${unit}`}</b><span>{data[hover].label}</span></div>}
      <TableView head={head} rows={data} />
    </div>
  );
}

/** Horizontal bars for a ranked or categorical comparison; the value sits at the tip. */
export function HBars({ data, max, format, head, sub }: { data: (Datum & { sub?: string })[]; max?: number; format?: (v: number) => string; head: [string, string]; sub?: ReactNode }) {
  const m = max ?? niceMax(Math.max(...data.map((d) => d.value), 0));
  const fmt = format ?? ((v: number) => String(v));
  return (
    <div>
      <div className="hbars" role="list">
        {data.map((d, i) => (
          <div key={i} className="hbar" role="listitem" title={d.tip ?? `${d.label}: ${fmt(d.value)}`} tabIndex={0}>
            <span className="hbar-label">{d.label}{d.sub && <span className="tiny muted"> · {d.sub}</span>}</span>
            <span className="hbar-track"><i style={{ width: `${Math.max(0, Math.min(1, d.value / m)) * 100}%` }} /><b>{fmt(d.value)}</b></span>
          </div>
        ))}
      </div>
      {sub}
      <TableView head={head} rows={data.map((d) => ({ ...d, tip: d.tip ?? fmt(d.value) }))} />
    </div>
  );
}

/** One line over time with an end dot and end label, plus a crosshair readout. */
export function LineChart({ points, head, height = 160, format }: { points: { t: number; v: number; label: string }[]; head: [string, string]; height?: number; format?: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const fmt = format ?? ((v: number) => String(Math.round(v)));
  if (points.length < 2) return <p className="muted small">At least two entries are needed to draw a trend.</p>;
  const W = 560, padL = 40, padR = 46, padB = 20, padT = 10, plotH = height - padB - padT;
  const vs = points.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = Math.max(40, hi - lo), y0 = lo - span * 0.15, y1 = hi + span * 0.15;
  const t0 = points[0].t, t1 = points[points.length - 1].t || t0 + 1;
  const x = (t: number) => padL + ((t - t0) / Math.max(1, t1 - t0)) * (W - padL - padR);
  const y = (v: number) => padT + plotH - ((v - y0) / (y1 - y0)) * plotH;
  const ticks = [lo, (lo + hi) / 2, hi].filter((v, i, a) => a.indexOf(v) === i);
  const last = points[points.length - 1];
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" role="img" aria-label={`${head[1]} over time`} style={{ display: 'block', overflow: 'visible' }}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; let best = 0; points.forEach((p, i) => { if (Math.abs(x(p.t) - px) < Math.abs(x(points[best].t) - px)) best = i; }); setHover(best); }} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => <g key={t}><line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} /><text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize={10} fill="var(--muted)">{fmt(t)}</text></g>)}
        <polyline points={points.map((p) => `${x(p.t)},${y(p.v)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={x(points[hover].t)} x2={x(points[hover].t)} y1={padT} y2={padT + plotH} stroke="var(--faint)" strokeWidth={1} />}
        {(hover !== null ? [points[hover]] : []).concat([last]).map((p, i) => <circle key={i} cx={x(p.t)} cy={y(p.v)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />)}
        <text x={x(last.t) + 9} y={y(last.v) + 4} fontSize={11} fontWeight={700} fill="var(--ink)">{fmt(last.v)}</text>
        <text x={padL} y={height - 5} fontSize={10} fill="var(--muted)">{points[0].label}</text>
        <text x={W - padR} y={height - 5} fontSize={10} fill="var(--muted)" textAnchor="end">{last.label}</text>
      </svg>
      {hover !== null && <div className="chart-tip" style={{ left: `${(x(points[hover].t) / W) * 100}%` }}><b>{fmt(points[hover].v)}</b><span>{points[hover].label}</span></div>}
      <TableView head={head} rows={points.map((p) => ({ label: p.label, value: p.v, tip: fmt(p.v) }))} />
    </div>
  );
}
