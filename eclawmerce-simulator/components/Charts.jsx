'use client';

import { useEffect, useRef, useState } from 'react';
import { clamp, quad } from '@/lib/engine';

function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

export function Matrix({ opps }) {
  const [ref, { w: W, h: H }] = useSize();
  const L = 44, B = 40, T = 14, R = 14, sm = W < 520;
  const x = (e) => L + ((e - 0.5) / 10) * (W - L - R);
  const y = (i) => H - B - ((i - 0.5) / 10) * (H - B - T);
  const seen = {};
  return (
    <div className="fig">
      <svg ref={ref} role="img" aria-label="Impact versus effort matrix">
        {W > 0 && (
          <>
            <rect x={x(0.5)} y={y(10.5)} width={x(4.5) - x(0.5)} height={y(6.5) - y(10.5)} fill="var(--red)" opacity=".08" />
            <line x1={x(4.5)} x2={x(4.5)} y1={T} y2={H - B} stroke="var(--line)" strokeDasharray="4 4" />
            <line x1={L} x2={W - R} y1={y(6.5)} y2={y(6.5)} stroke="var(--line)" strokeDasharray="4 4" />
            <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--ink)" strokeWidth="2" />
            <line x1={L} x2={L} y1={T} y2={H - B} stroke="var(--ink)" strokeWidth="2" />
            <text x={(L + W - R) / 2} y={H - 10} textAnchor="middle" fontSize="13" fill="var(--mut)">Effort →</text>
            <text transform={`translate(16 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="13" fill="var(--mut)">Impact →</text>
            {!sm && [1, 5, 10].map((v) => (
              <text key={v} x={x(v)} y={H - B + 16} textAnchor="middle" fontSize="12" fill="var(--mut)">{v}</text>
            ))}
            {opps.map((o, i) => {
              const key = o.effort + '-' + o.impact;
              const k = (seen[key] = (seen[key] || 0) + 1);
              const q = quad(o);
              const c = q === 'Quick win' ? 'var(--red)' : q === 'Strategic bet' ? 'var(--ink)' : 'var(--mut)';
              const cx = clamp(x(o.effort) + (k - 1) * 26, L + 14, W - R - 14);
              const cy = y(o.impact);
              return (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="13" fill={c} />
                  <text x={cx} y={cy + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill={c === 'var(--ink)' ? 'var(--bg)' : '#fff'}>{i + 1}</text>
                </g>
              );
            })}
          </>
        )}
      </svg>
    </div>
  );
}

export function RoiChart({ r }) {
  const [ref, { w: W, h: H }] = useSize();
  const L = W < 520 ? 52 : 72, B = 34, T = 30, R = 16;
  const pts = Array.from({ length: 37 }, (_, m) => -r.impl + (r.net / 12) * m);
  const lo = Math.min(0, ...pts);
  const hi = Math.max(0, ...pts) || 1;
  const x = (m) => L + (m / 36) * (W - L - R);
  const y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const k = (v) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e3) + 'k');
  const showPay = Number.isFinite(r.payback) && r.payback <= 36;
  const px = showPay ? x(r.payback) : 0;
  return (
    <div className="fig">
      <svg ref={ref} role="img" aria-label="Cumulative net return over 36 months">
        {W > 0 && (
          <>
            {[lo, (lo + hi) / 2, hi].map((v, i) => (
              <text key={i} x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--mut)">
                {v < 0 ? '−' : ''}${k(Math.abs(v))}
              </text>
            ))}
            <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="var(--ink)" strokeWidth="2" />
            {[0, 12, 24, 36].map((m) => (
              <text key={m} x={x(m)} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--mut)">{m ? 'Month ' + m : 'Start'}</text>
            ))}
            <polyline fill="none" stroke="var(--red)" strokeWidth="3" points={pts.map((v, m) => x(m) + ',' + y(v)).join(' ')} />
            {showPay && (
              <>
                <line x1={px} x2={px} y1={T - 6} y2={H - B} stroke="var(--ink)" strokeDasharray="3 4" />
                <text x={clamp(px, L + 60, W - R - 60)} y={T - 12} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">
                  Payback · month {Math.max(1, Math.round(r.payback))}
                </text>
              </>
            )}
          </>
        )}
      </svg>
    </div>
  );
}

// Readiness score as a ring. value 0-100.
export function Gauge({ value, label }) {
  const r = 78, c = 2 * Math.PI * r, v = clamp(value, 0, 100);
  return (
    <svg className="gauge" viewBox="0 0 200 200" role="img" aria-label={`${label}: ${v} out of 100`}>
      <defs>
        <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5dc1f5" />
          <stop offset="1" stopColor="#2d6bf4" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r={r} fill="none" stroke="var(--soft)" strokeWidth="16" />
      <circle
        cx="100" cy="100" r={r} fill="none" stroke="url(#gauge-grad)" strokeWidth="16" strokeLinecap="round"
        strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 100 100)"
      />
      <text x="100" y="106" textAnchor="middle" fontSize="54" fontWeight="800" letterSpacing="-2" fill="var(--ink)">{v}</text>
      <text x="100" y="134" textAnchor="middle" fontSize="13" fill="var(--mut)" fontFamily="var(--mono)" letterSpacing="1">/ 100</text>
    </svg>
  );
}
