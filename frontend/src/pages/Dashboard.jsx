import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import client from '../api/client';

function formatDay(d) {
  const date = new Date(d + 'T00:00:00');
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const tickStyle = { fontSize: 11, fill: '#5B6472', fontFamily: 'IBM Plex Mono, monospace' };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--color-board)] text-white rounded-lg px-3.5 py-2.5 shadow-lg">
      <p className="font-mono text-[10px] text-white/40 tracking-widest mb-1.5">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-sm flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-white/70">{p.name}</span>
          <span className="font-mono font-semibold ml-auto">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    client.get('/analytics').then(({ data }) => setData(data));
  }, []);

  if (!data) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-10 text-[var(--color-slate)] font-mono text-sm">
        Loading dashboard…
      </div>
    );
  }

  const trend = data.daily_trend.map((d) => ({ ...d, label: formatDay(d.day) }));

  const stats = [
    { label: 'ACTIVE QUEUES', value: data.summary.total_queues },
    { label: 'CURRENTLY WAITING', value: data.summary.total_waiting },
    { label: 'AVG. WAIT TIME', value: data.summary.avg_wait_minutes, suffix: 'min', highlight: true },
    { label: 'SERVED TODAY', value: data.summary.served_today },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <p className="font-mono text-xs tracking-widest text-[var(--color-amber-dim)] mb-2">MANAGER OVERVIEW</p>
      <h1 className="font-display text-3xl font-semibold text-[var(--color-ink)] mb-1">Dashboard</h1>
      <p className="text-[var(--color-slate)] mb-8">Analytics across all of your queues.</p>

      {/* Board strip — headline stats */}
      <div className="relative overflow-hidden bg-[var(--color-board)] rounded-2xl mb-10">
        <div className="absolute inset-0 opacity-[0.04] bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,white_2px,white_3px)]" />
        <div className="relative grid grid-cols-2 md:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`px-6 py-6 md:py-8 ${i !== 0 ? 'border-l border-white/10' : ''} ${i >= 2 ? 'border-t md:border-t-0 border-white/10' : ''}`}
            >
              <p className="font-mono text-[10px] tracking-widest text-white/40 mb-2.5">{s.label}</p>
              <p
                className={`font-mono text-4xl font-semibold ${
                  s.highlight ? 'text-[var(--color-amber)] led-glow' : 'text-white'
                }`}
              >
                {s.value}
                {s.suffix && <span className="text-base text-white/40 ml-1">{s.suffix}</span>}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6 mb-10">
        <div className="bg-[var(--color-paper-card)] border border-black/5 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--color-slate)]" />
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--color-amber)] -ml-1" />
            <h2 className="font-display font-semibold text-[var(--color-ink)] ml-1">Queue activity (14 days)</h2>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={trend} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,34,48,0.08)" vertical={false} />
              <XAxis dataKey="label" tick={tickStyle} axisLine={{ stroke: 'rgba(30,34,48,0.1)' }} tickLine={false} />
              <YAxis tick={tickStyle} allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(30,34,48,0.04)' }} />
              <Bar dataKey="added" name="Tokens added" fill="#5B6472" radius={[4, 4, 0, 0]} maxBarSize={18} />
              <Bar dataKey="served" name="Tokens served" fill="#E9A23B" radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-5 mt-1 font-mono text-[11px] text-[var(--color-slate)]">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#5B6472]" /> added</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[var(--color-amber)]" /> served</span>
          </div>
        </div>

        <div className="bg-[var(--color-paper-card)] border border-black/5 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--color-amber)]" />
            <h2 className="font-display font-semibold text-[var(--color-ink)] ml-1">Average wait time trend</h2>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,34,48,0.08)" vertical={false} />
              <XAxis dataKey="label" tick={tickStyle} axisLine={{ stroke: 'rgba(30,34,48,0.1)' }} tickLine={false} />
              <YAxis tick={tickStyle} unit="m" axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(30,34,48,0.15)' }} />
              <Line
                type="monotone"
                dataKey="avg_wait_minutes"
                name="Avg wait"
                stroke="#E9A23B"
                strokeWidth={3}
                dot={{ r: 3.5, fill: '#E9A23B', strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: '#E9A23B', strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per-queue breakdown */}
      <h2 className="font-display font-semibold text-lg text-[var(--color-ink)] mb-4">Per-queue breakdown</h2>
      <div className="overflow-x-auto rounded-xl border border-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[var(--color-board)] text-left text-white/50">
              <th className="px-5 py-3 font-mono text-[11px] tracking-widest font-medium">QUEUE</th>
              <th className="px-5 py-3 font-mono text-[11px] tracking-widest font-medium">WAITING</th>
              <th className="px-5 py-3 font-mono text-[11px] tracking-widest font-medium">TOTAL TOKENS</th>
              <th className="px-5 py-3 font-mono text-[11px] tracking-widest font-medium">CANCELLED</th>
              <th className="px-5 py-3 font-mono text-[11px] tracking-widest font-medium">AVG. WAIT (MIN)</th>
            </tr>
          </thead>
          <tbody>
            {data.per_queue.map((q) => (
              <tr key={q.queue_id} className="border-t border-black/5 bg-[var(--color-paper-card)] hover:bg-black/[0.02] transition-colors">
                <td className="px-5 py-3 font-medium text-[var(--color-ink)]">{q.name}</td>
                <td className="px-5 py-3 font-mono">{q.waiting_count}</td>
                <td className="px-5 py-3 font-mono">{q.total_tokens}</td>
                <td className="px-5 py-3 font-mono">{q.cancelled_count}</td>
                <td className="px-5 py-3 font-mono text-[var(--color-amber-dim)] font-semibold">{q.avg_wait_minutes}</td>
              </tr>
            ))}
            {data.per_queue.length === 0 && (
              <tr className="bg-[var(--color-paper-card)]">
                <td colSpan={5} className="px-5 py-6 text-center text-[var(--color-slate)]">
                  No queues yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
