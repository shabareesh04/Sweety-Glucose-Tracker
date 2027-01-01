import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  ListChecks,
  Loader2,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { readingsApi, reportsApi } from '../services/api';
import {
  formatLongDate,
  formatShortChipDate,
  getLocalTodayString,
} from '../utils/dateUtils';
import { formatSlotLabel, TIME_SLOTS } from '../utils/validation';
import AppHeader from '../components/AppHeader';
import DateStepper from '../components/DateStepper';
import DailyAverageChart from '../components/DailyAverageChart';
import GlucoseTrendChart from '../components/GlucoseTrendChart';
import ReadingModal from '../components/ReadingModal';

const PERIOD_TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month to date' },
  { id: 'monthly', label: 'Previous month' },
];

const SLOT_BADGE_STYLES = {
  'Morning fasting': 'bg-[#fff2e6] text-[#c95d1d]',
  'After breakfast': 'bg-[#fff6dc] text-[#a8710b]',
  'After lunch': 'bg-[#e6f6f2] text-[#006d5b]',
  'After dinner': 'bg-[#efeefe] text-[#534ab8]',
};

function formatRangeHeading(startDate, endDate) {
  if (!startDate || !endDate) return '';
  if (startDate === endDate) return formatShortChipDate(startDate);
  return `${formatShortChipDate(startDate)} – ${formatShortChipDate(endDate)}`;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function ReportsPage() {
  const { handleSessionExpired } = useAuth();
  const navigate = useNavigate();

  const today = getLocalTodayString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [period, setPeriod] = useState('monthly');
  const [chartMode, setChartMode] = useState('average'); // 'average' | 'slots'
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const fetchReport = useCallback(
    async (dateValue, periodValue) => {
      setLoading(true);
      setError('');

      try {
        const data = await reportsApi.getReport(dateValue, periodValue);
        setReport(data);
      } catch (err) {
        if (err.status === 401) {
          handleSessionExpired();
          navigate('/login', { replace: true });
          return;
        }
        setError(err.message || 'Could not load report.');
        setReport(null);
      } finally {
        setLoading(false);
      }
    },
    [handleSessionExpired, navigate]
  );

  useEffect(() => {
    if (!selectedDate) return;
    fetchReport(selectedDate, period);
  }, [selectedDate, period, fetchReport]);

  const hasReadings = Boolean(report && report.total_readings > 0);
  const formattedAverage =
    report && report.average !== null
      ? Number(report.average).toFixed(1)
      : null;

  const handleExportCsv = () => {
    if (!hasReadings) return;

    const rows = [
      ['Date', 'Time Slot', 'Glucose (mg/dL)'],
      ...report.readings.map((r) => [
        r.reading_date,
        r.time_slot,
        r.glucose_value,
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sweety-report-${report.start_date}-to-${report.end_date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveFromReports = async (payload) => {
    try {
      await readingsApi.create(payload);
      setAddOpen(false);
      await fetchReport(selectedDate, period);
    } catch (err) {
      if (err.status === 401) {
        setAddOpen(false);
        handleSessionExpired();
        navigate('/login', { replace: true });
        return;
      }
      throw err;
    }
  };

  return (
    <div className="min-h-screen bg-[#f5fbf9]">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Heading + Date Stepper + Add button */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0f2b29] sm:text-[32px]">
              Reports
            </h1>
            <p className="mt-0.5 text-sm text-[#627774]">
              {formatLongDate(selectedDate)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
            <DateStepper
              selectedDate={selectedDate}
              onChange={setSelectedDate}
              disableFuture={false}
            />

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66] focus:ring-offset-1 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add reading
            </button>
          </div>
        </div>

        {/* Period Segmented Tabs + Export CSV */}
        <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Report period"
            className="grid grid-cols-3 gap-1 rounded-xl bg-[#ebf3f0] p-1 sm:inline-flex"
          >
            {PERIOD_TABS.map((tab) => {
              const isSelected = tab.id === period;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setPeriod(tab.id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:px-4 sm:text-sm cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#006d5b] shadow-xs'
                      : 'text-[#556d69] hover:text-[#0f2b29]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!hasReadings}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#006d5b] transition-colors hover:bg-[#e3f6f1] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Date Range Heading */}
        <p className="font-display mt-5 text-lg font-extrabold tracking-tight text-[#0f2b29] sm:text-xl">
          {report ? formatRangeHeading(report.start_date, report.end_date) : '—'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="surface-card mt-4 flex items-center justify-center gap-2 rounded-[20px] py-16 text-sm text-[#627774]">
            <Loader2 className="h-5 w-5 animate-spin text-[#007a66]" />
            Generating report...
          </div>
        ) : (
          <>
            {/* 4 KPI Cards matching mockup order & soft colors */}
            <section
              aria-label="Report summary statistics"
              className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            >
              {/* Average */}
              <div className="surface-card rounded-[18px] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e3f6f1] text-[#007a66]"
                    aria-hidden="true"
                  >
                    <Activity className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-[#627774] sm:text-[13px]">
                    Average
                  </span>
                </div>
                <div className="mt-3.5 flex items-baseline gap-1.5">
                  <span className="font-display tabular-nums text-2xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                    {formattedAverage !== null ? formattedAverage : '—'}
                  </span>
                  {formattedAverage !== null && (
                    <span className="text-xs font-medium text-[#7a908c]">
                      mg/dL
                    </span>
                  )}
                </div>
              </div>

              {/* Highest */}
              <div className="surface-card rounded-[18px] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff1e6] text-[#d97724]"
                    aria-hidden="true"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-[#627774] sm:text-[13px]">
                    Highest
                  </span>
                </div>
                <div className="mt-3.5 flex items-baseline gap-1.5">
                  <span className="font-display tabular-nums text-2xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                    {hasReadings ? report.highest : '—'}
                  </span>
                  {hasReadings && (
                    <span className="text-xs font-medium text-[#7a908c]">
                      mg/dL
                    </span>
                  )}
                </div>
              </div>

              {/* Lowest */}
              <div className="surface-card rounded-[18px] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e8f1ff] text-[#3a7bd5]"
                    aria-hidden="true"
                  >
                    <ArrowDownRight className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-[#627774] sm:text-[13px]">
                    Lowest
                  </span>
                </div>
                <div className="mt-3.5 flex items-baseline gap-1.5">
                  <span className="font-display tabular-nums text-2xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                    {hasReadings ? report.lowest : '—'}
                  </span>
                  {hasReadings && (
                    <span className="text-xs font-medium text-[#7a908c]">
                      mg/dL
                    </span>
                  )}
                </div>
              </div>

              {/* Readings */}
              <div className="surface-card rounded-[18px] p-4 sm:p-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#efeefe] text-[#6259c9]"
                    aria-hidden="true"
                  >
                    <ListChecks className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-[#627774] sm:text-[13px]">
                    Readings
                  </span>
                </div>
                <div className="mt-3.5 flex items-baseline gap-1.5">
                  <span className="font-display tabular-nums text-2xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                    {report ? report.total_readings : 0}
                  </span>
                </div>
              </div>
            </section>

            {/* Glucose Trend Chart (toggle between Daily average area chart & By meal slot line chart) */}
            <div className="mt-5">
              {chartMode === 'average' ? (
                <DailyAverageChart
                  readings={report ? report.readings : []}
                  rightControl={
                    <div className="inline-flex rounded-xl bg-[#eff5f3] p-1">
                      <button
                        type="button"
                        onClick={() => setChartMode('average')}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#006d5b] shadow-xs cursor-pointer"
                      >
                        Daily avg
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMode('slots')}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#627774] hover:text-[#0f2b29] cursor-pointer"
                      >
                        By slot
                      </button>
                    </div>
                  }
                />
              ) : (
                <GlucoseTrendChart
                  readings={report ? report.readings : []}
                  rightControl={
                    <div className="inline-flex rounded-xl bg-[#eff5f3] p-1">
                      <button
                        type="button"
                        onClick={() => setChartMode('average')}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#627774] hover:text-[#0f2b29] cursor-pointer"
                      >
                        Daily avg
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMode('slots')}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#006d5b] shadow-xs cursor-pointer"
                      >
                        By slot
                      </button>
                    </div>
                  }
                />
              )}
            </div>

            {/* Reading Details (Mobile compact cards + Desktop table) */}
            <section
              aria-label="Reading details"
              className="surface-card mt-5 overflow-hidden rounded-[20px]"
            >
              <div className="flex items-center justify-between border-b border-[#eef4f2] px-5 py-4 sm:px-6">
                <h2 className="text-[17px] font-bold tracking-tight text-[#0f2b29]">
                  Reading details
                </h2>
                {hasReadings && (
                  <span className="tabular-nums rounded-full bg-[#e3f6f1] px-2.5 py-0.5 text-xs font-bold text-[#006d5b]">
                    {report.readings.length}{' '}
                    {report.readings.length === 1 ? 'entry' : 'entries'}
                  </span>
                )}
              </div>

              {!hasReadings ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm font-semibold text-[#0f2b29]">
                    No readings found for{' '}
                    {report
                      ? formatRangeHeading(report.start_date, report.end_date)
                      : 'this period'}
                    .
                  </p>
                  <p className="mt-1 text-xs text-[#627774]">
                    Try another date or period, or add a reading above.
                  </p>
                </div>
              ) : (
                <>
                  {/* Compact cards on mobile (zero horizontal scroll) */}
                  <ul
                    aria-label="Reading details mobile cards"
                    className="divide-y divide-[#eef4f2] sm:hidden"
                  >
                    {report.readings.map((reading) => (
                      <li key={reading.id} className="px-4 py-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#0f2b29]">
                            {formatShortChipDate(reading.reading_date)}
                          </span>
                          <span className="tabular-nums shrink-0">
                            <span className="font-display text-base font-extrabold text-[#0f2b29]">
                              {reading.glucose_value}
                            </span>{' '}
                            <span className="text-[11px] font-medium text-[#7a908c]">
                              mg/dL
                            </span>
                          </span>
                        </div>
                        <div className="mt-2">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              SLOT_BADGE_STYLES[reading.time_slot] ||
                              'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {formatSlotLabel(reading.time_slot)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Clean table on tablet & desktop */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#eef4f2] bg-[#f7fbf9] text-[11px] font-bold uppercase tracking-wider text-[#627774]">
                          <th className="px-6 py-3">Date</th>
                          <th className="px-6 py-3">Time slot</th>
                          <th className="px-6 py-3 text-right">Glucose</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef4f2]">
                        {report.readings.map((reading) => (
                          <tr
                            key={reading.id}
                            className="transition-colors hover:bg-[#f7fbf9]"
                          >
                            <td className="px-6 py-3.5 font-semibold text-[#0f2b29]">
                              {formatShortChipDate(reading.reading_date)}
                            </td>
                            <td className="px-6 py-3.5">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  SLOT_BADGE_STYLES[reading.time_slot] ||
                                  'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {formatSlotLabel(reading.time_slot)}
                              </span>
                            </td>
                            <td className="tabular-nums px-6 py-3.5 text-right">
                              <span className="font-display font-bold text-[#0f2b29]">
                                {reading.glucose_value}
                              </span>{' '}
                              <span className="text-xs text-[#7a908c]">
                                mg/dL
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-center text-xs text-[#7a908c] sm:px-6">
        Sweety – Blood Glucose Tracker. Personal record-keeping only; not for
        medical diagnosis or treatment advice.
      </footer>

      <ReadingModal
        isOpen={addOpen}
        mode="add"
        initialDate={today}
        initialSlot={TIME_SLOTS[0]}
        reading={null}
        existingSlotsForDate={[]}
        onSave={handleSaveFromReports}
        onClose={() => setAddOpen(false)}
      />
    </div>
  );
}

export default ReportsPage;
