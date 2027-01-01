import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatAxisDate, formatShortChipDate } from '../utils/dateUtils';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#e2eeea] bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-[#0f2b29]">
        {formatShortChipDate(point.reading_date)}
      </p>
      <p className="tabular-nums mt-1 text-sm font-bold text-[#007a66]">
        {point.average.toFixed(1)}{' '}
        <span className="text-xs font-medium text-[#627774]">mg/dL</span>
      </p>
      <p className="mt-0.5 text-[11px] text-[#7a908c]">
        From {point.count} {point.count === 1 ? 'reading' : 'readings'}
      </p>
    </div>
  );
}

// Soft mint gradient area chart of daily average glucose values (matches reference design)
function DailyAverageChart({ readings, title = 'Glucose trend', rightControl = null, bare = false }) {
  const chartData = useMemo(() => {
    const byDate = new Map();
    for (const r of readings) {
      if (!byDate.has(r.reading_date)) {
        byDate.set(r.reading_date, { sum: 0, count: 0 });
      }
      const entry = byDate.get(r.reading_date);
      entry.sum += r.glucose_value;
      entry.count += 1;
    }

    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([reading_date, { sum, count }]) => ({
        reading_date,
        dateLabel: formatAxisDate(reading_date),
        average: Number((sum / count).toFixed(1)),
        count,
      }));
  }, [readings]);

  const inner = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold tracking-tight text-[#0f2b29]">
            {title}
          </h2>
          <p className="mt-1 flex items-center gap-2 text-xs font-medium text-[#627774]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-[#007a66]"
              aria-hidden="true"
            />
            Daily average · mg/dL
          </p>
        </div>

        {rightControl}
      </div>

      {chartData.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cfe5df] bg-[#f6fbf9] px-6 py-12 text-center">
          <TrendingUp className="h-6 w-6 text-[#007a66]" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#0f2b29]">
            No trend data for this range yet.
          </p>
          <p className="mt-1 text-xs text-[#627774]">
            Log readings to see your daily average trend line.
          </p>
        </div>
      ) : (
        <div className="mt-5 h-[240px] w-full sm:h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -14, bottom: 4 }}
            >
              <defs>
                <linearGradient id="sweetyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#008972" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#008972" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 4"
                stroke="#e5eeeb"
              />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11, fill: '#6c827e' }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#6c827e' }}
                axisLine={false}
                tickLine={false}
                domain={[
                  (dataMin) => Math.max(40, Math.floor((dataMin - 10) / 10) * 10),
                  (dataMax) => Math.min(600, Math.ceil((dataMax + 10) / 10) * 10),
                ]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="linear"
                dataKey="average"
                stroke="#007a66"
                strokeWidth={2.5}
                fill="url(#sweetyAreaGrad)"
                dot={{
                  r: 4.5,
                  fill: '#ffffff',
                  stroke: '#007a66',
                  strokeWidth: 2.2,
                }}
                activeDot={{
                  r: 6,
                  fill: '#007a66',
                  stroke: '#ffffff',
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );

  if (bare) return inner;

  return (
    <section
      aria-label="Glucose trend chart"
      className="surface-card rounded-[20px] p-5 sm:p-6"
    >
      {inner}
    </section>
  );
}

export default DailyAverageChart;
