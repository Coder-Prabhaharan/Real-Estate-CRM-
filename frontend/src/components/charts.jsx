import { useId } from 'react';
import { formatCompactCurrency, formatNumber } from '../utils/format';

export const CHART_COLORS = ['#2563EB', '#7C3AED', '#0891B2', '#16A34A', '#D97706', '#DC2626', '#64748B', '#0EA5E9'];

function normalize(data = []) {
  return (data || []).map((item) => ({
    label: item.label ?? '',
    value: Number(item.value ?? 0)
  }));
}

export function LineChart({ data = [], color = '#2563EB', height = 240, money = false }) {
  const gradientId = useId().replace(/:/g, '');
  const points = normalize(data);
  if (!points.length) {
    return <div className="state" style={{ padding: '30px 10px' }}><p>No data for this period</p></div>;
  }

  const width = 620;
  const chartHeight = height;
  const padding = { top: 18, right: 16, bottom: 34, left: 46 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;
  const max = Math.max(...points.map((p) => p.value), 1);
  const stepX = points.length > 1 ? innerWidth / (points.length - 1) : innerWidth;

  const coords = points.map((point, index) => {
    const x = padding.left + stepX * index;
    const y = padding.top + innerHeight - (point.value / max) * innerHeight;
    return { ...point, x, y };
  });

  const line = coords.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`).join(' ');
  const area = `${line} L${coords[coords.length - 1].x},${padding.top + innerHeight} L${coords[0].x},${padding.top + innerHeight} Z`;
  const gridCount = 4;
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${chartHeight}`} role="img" aria-label="Line chart">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.24" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {Array.from({ length: gridCount + 1 }, (_, index) => {
        const y = padding.top + (innerHeight / gridCount) * index;
        const value = max - (max / gridCount) * index;
        return (
          <g key={index}>
            <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 4" />
            <text x={padding.left - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="#94A3B8">
              {money ? formatCompactCurrency(value) : formatNumber(Math.round(value))}
            </text>
          </g>
        );
      })}
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle cx={point.x} cy={point.y} r="3.4" fill="#fff" stroke={color} strokeWidth="2" />
          <title>{`${point.label}: ${money ? formatCompactCurrency(point.value) : formatNumber(point.value)}`}</title>
        </g>
      ))}
      {coords.map((point, index) =>
        index % labelEvery === 0 || index === coords.length - 1 ? (
          <text key={`label-${index}`} x={point.x} y={chartHeight - 12} textAnchor="middle" fontSize="10" fill="#64748B">
            {point.label}
          </text>
        ) : null
      )}
    </svg>
  );
}

export function BarChart({ data = [], color = '#2563EB', height = 240, money = false }) {
  const points = normalize(data);
  if (!points.length) {
    return <div className="state" style={{ padding: '30px 10px' }}><p>No data for this period</p></div>;
  }

  const width = 620;
  const padding = { top: 18, right: 16, bottom: 38, left: 46 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const max = Math.max(...points.map((p) => p.value), 1);
  const slot = innerWidth / points.length;
  const barWidth = Math.min(38, slot * 0.58);
  const labelEvery = Math.max(1, Math.ceil(points.length / 8));

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart">
      {Array.from({ length: 5 }, (_, index) => {
        const y = padding.top + (innerHeight / 4) * index;
        const value = max - (max / 4) * index;
        return (
          <g key={index}>
            <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 4" />
            <text x={padding.left - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="#94A3B8">
              {money ? formatCompactCurrency(value) : formatNumber(Math.round(value))}
            </text>
          </g>
        );
      })}
      {points.map((point, index) => {
        const barHeight = Math.max((point.value / max) * innerHeight, point.value > 0 ? 3 : 0);
        const x = padding.left + slot * index + (slot - barWidth) / 2;
        const y = padding.top + innerHeight - barHeight;
        return (
          <g key={`${point.label}-${index}`}>
            <rect x={x} y={y} width={barWidth} height={barHeight} rx="5" fill={color} opacity={0.9}>
              <title>{`${point.label}: ${money ? formatCompactCurrency(point.value) : formatNumber(point.value)}`}</title>
            </rect>
            {(index % labelEvery === 0) && (
              <text x={x + barWidth / 2} y={height - 12} textAnchor="middle" fontSize="10" fill="#64748B">
                {point.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function DonutChart({ data = [], centerLabel = 'Total', money = false }) {
  const points = normalize(data).filter((item) => item.value > 0);
  const total = points.reduce((sum, item) => sum + item.value, 0);
  if (!total) {
    return <div className="state" style={{ padding: '30px 10px' }}><p>No data available</p></div>;
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="Donut chart">
        <circle cx="75" cy="75" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="18" />
        {points.map((point, index) => {
          const fraction = point.value / total;
          const dash = fraction * circumference;
          const circle = (
            <circle
              key={point.label}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth="18"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 75 75)"
              strokeLinecap="butt"
            >
              <title>{`${point.label}: ${money ? formatCompactCurrency(point.value) : formatNumber(point.value)}`}</title>
            </circle>
          );
          offset += dash;
          return circle;
        })}
        <text x="75" y="70" textAnchor="middle" fontSize="10" fill="#94A3B8">
          {centerLabel}
        </text>
        <text x="75" y="88" textAnchor="middle" fontSize="19" fontWeight="700" fill="#0F172A">
          {money ? formatCompactCurrency(total) : formatNumber(total)}
        </text>
      </svg>
      <div className="chart-legend" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 7, marginTop: 0 }}>
        {points.map((point, index) => (
          <div className="legend-item" key={point.label}>
            <span className="legend-dot" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />
            <span>{point.label}</span>
            <strong style={{ marginLeft: 4, color: 'var(--text-soft)' }}>{formatNumber(point.value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBars({ data = [], money = false, color = '#2563EB' }) {
  const points = normalize(data);
  const max = Math.max(...points.map((point) => point.value), 1);
  if (!points.length) {
    return <p className="muted tiny">No data available.</p>;
  }
  return (
    <div className="bars">
      {points.map((point) => (
        <div className="bar-row" key={point.label}>
          <span className="bar-label" title={point.label}>{point.label}</span>
          <span className="bar-track">
            <span
              className="bar-fill"
              style={{ width: `${Math.max((point.value / max) * 100, 2)}%`, background: color }}
            />
          </span>
          <span className="bar-value">{money ? formatCompactCurrency(point.value) : formatNumber(point.value)}</span>
        </div>
      ))}
    </div>
  );
}
