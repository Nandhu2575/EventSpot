// Bar chart of registrations per day, drawn as SVG (no chart library needed).
export default function TrendChart({ data, height = 160, width = 640 }) {
  if (!data?.length) return null;
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((s, d) => s + d.count, 0);
  const pad = { top: 12, right: 8, bottom: 24, left: 28 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / data.length;
  const barW = Math.max(4, slot * 0.62);
  const label = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const every = Math.ceil(data.length / 7);

  return (
    <figure className="chart">
      <figcaption>
        <strong>{total}</strong> registrations in the last {data.length} days
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Registrations per day">
        {[0, 0.5, 1].map((t) => {
          const y = pad.top + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="grid" />
              <text x={pad.left - 6} y={y + 4} textAnchor="end" className="axis">{Math.round(max * t)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.count / max) * innerH;
          const x = pad.left + i * slot + (slot - barW) / 2;
          return (
            <g key={d.date}>
              <rect x={x} y={pad.top + innerH - h} width={barW} height={h} rx="2" className="bar">
                <title>{`${label(d.date)}: ${d.count}`}</title>
              </rect>
              {i % every === 0 && (
                <text x={x + barW / 2} y={height - 6} textAnchor="middle" className="axis">{label(d.date)}</text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
