import { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateUtils';
import { TIME_SLOTS } from '../utils/validation';

const SLOT_COLORS = {
  'Morning fasting': '#d97706', // amber-600
  'After breakfast': '#0d9488', // teal-600
  'After lunch': '#059669', // emerald-600
  'After dinner': '#4f46e5', // indigo-600
};

function formatShortDate(dateString) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString || '';
  }
  const [year, month, day] = dateString.split('-').map(Number);
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const readingDate = payload[0]?.payload?.reading_date;

  return (
    <div className="rounded-2xl border border-teal-950/[0.08] bg-white/95 px-4 py-3 text-xs shadow-xl backdrop-blur">
      <p className="mb-2 border-b border-slate-100 pb-1.5 font-semibold text-slate-900">
        {formatDisplayDate(readingDate)}
      </p>
      <ul className="space-y-1.5">
        {payload.map((entry) => (
          <li
            key={entry.dataKey}
            className="flex items-center justify-between gap-5"
          >
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="tabular-nums font-bold text-slate-900">
              {entry.value} mg/dL
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GlucoseTrendChart({ readings, rightControl = null }) {
  const chartData = useMemo(() => {
    const byDate = new Map();

    for (const reading of readings) {
      if (!byDate.has(reading.reading_date)) {
        byDate.set(reading.reading_date, {
          reading_date: reading.reading_date,
          dateLabel: formatShortDate(reading.reading_date),
        });
      }
      byDate.get(reading.reading_date)[reading.time_slot] =
        reading.glucose_value;
    }

    return Array.from(byDate.values()).sort((a, b) =>
      a.reading_date.localeCompare(b.reading_date)
    );
  }, [readings]);

  return (
    <section
      aria-label="Glucose trend chart"
      className="surface-card rounded-[20px] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold tracking-tight text-[#0f2b29]">
            Glucose trend
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#627774]">
            By meal slot · mg/dL (missing readings left blank)
          </p>
        </div>
        {rightControl}
      </div>

      {chartData.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-teal-200 bg-teal-50/40 px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-teal-600 shadow-xs ring-1 ring-teal-100">
            <TrendingUp className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No trend data available for this period.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Log readings from the Dashboard to see your glucose trend line.
          </p>
        </div>
      ) : (
        <div className="mt-6 h-[300px] w-full sm:h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 12, right: 20, left: 6, bottom: 8 }}
            >
              <CartesianGrid
                vertical={false}
                strokeDasharray="4 4"
                stroke="#e2eeec"
              />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                domain={[
                  (dataMin) => Math.max(40, Math.floor(dataMin - 15)),
                  (dataMax) => Math.min(600, Math.ceil(dataMax + 15)),
                ]}
                label={{
                  value: 'mg/dL',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fontSize: 11, fill: '#94a3b8', fontWeight: 600 },
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
              />
              {TIME_SLOTS.map((slot) => (
                <Line
                  key={slot}
                  type="monotone"
                  dataKey={slot}
                  name={slot}
                  stroke={SLOT_COLORS[slot]}
                  strokeWidth={2.5}
                  dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: '#ffffff' }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default GlucoseTrendChart;
