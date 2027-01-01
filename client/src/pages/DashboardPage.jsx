import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Coffee,
  Droplet,
  Loader2,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { readingsApi } from '../services/api';
import {
  formatLongDate,
  formatShortChipDate,
  getLocalTodayString,
  shiftLocalDate,
} from '../utils/dateUtils';
import { formatSlotLabel, TIME_SLOTS } from '../utils/validation';
import AppHeader from '../components/AppHeader';
import DateStepper from '../components/DateStepper';
import SunriseLandscape from '../components/SunriseLandscape';
import DailyAverageChart from '../components/DailyAverageChart';
import ReadingModal from '../components/ReadingModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

const SLOT_ROW_STYLES = {
  'Morning fasting': {
    icon: Sunrise,
    bg: 'bg-[#fff2e6]',
    color: 'text-[#e06a26]',
  },
  'After breakfast': {
    icon: Coffee,
    bg: 'bg-[#fff6dc]',
    color: 'text-[#c98810]',
  },
  'After lunch': {
    icon: Sun,
    bg: 'bg-[#e6f6f2]',
    color: 'text-[#00826d]',
  },
  'After dinner': {
    icon: Moon,
    bg: 'bg-[#efeefe]',
    color: 'text-[#6259c9]',
  },
};

function DashboardPage() {
  const { handleSessionExpired } = useAuth();
  const navigate = useNavigate();

  const today = getLocalTodayString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [readings, setReadings] = useState([]);
  const [allReadings, setAllReadings] = useState([]);
  const [trendRange, setTrendRange] = useState(7);
  const [loadingReadings, setLoadingReadings] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    slot: TIME_SLOTS[0],
    reading: null,
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadData = useCallback(
    async (dateToLoad) => {
      setLoadingReadings(true);
      setFetchError('');

      try {
        const [dayData, allData] = await Promise.all([
          readingsApi.getByDate(dateToLoad),
          readingsApi.getAll(),
        ]);
        setReadings(Array.isArray(dayData.readings) ? dayData.readings : []);
        setAllReadings(Array.isArray(allData.readings) ? allData.readings : []);
      } catch (error) {
        if (error.status === 401) {
          handleSessionExpired();
          navigate('/login', { replace: true });
          return;
        }
        setFetchError(error.message || 'Could not load readings.');
        setReadings([]);
      } finally {
        setLoadingReadings(false);
      }
    },
    [handleSessionExpired, navigate]
  );

  useEffect(() => {
    loadData(selectedDate);
  }, [selectedDate, loadData]);

  const stats = useMemo(() => {
    const count = readings.length;
    if (count === 0) {
      return { count: 0, average: null, highest: null, lowest: null };
    }

    const values = readings.map((item) => item.glucose_value);
    const total = values.reduce((sum, val) => sum + val, 0);

    return {
      count,
      average: (total / count).toFixed(1),
      highest: Math.max(...values),
      lowest: Math.min(...values),
    };
  }, [readings]);

  // Latest reading for selected date (falls back to most recent overall reading!)
  const latestReading = useMemo(() => {
    if (readings.length > 0) {
      return readings[readings.length - 1];
    }
    return null;
  }, [readings]);

  const readingsBySlot = useMemo(() => {
    const map = {};
    for (const reading of readings) {
      map[reading.time_slot] = reading;
    }
    return map;
  }, [readings]);

  const existingSlotsForDate = readings.map((item) => item.time_slot);

  // Filter readings for the 7-day or 30-day Glucose trend chart ending at selectedDate
  const trendReadings = useMemo(() => {
    const startDate = shiftLocalDate(selectedDate, -(trendRange - 1));
    return allReadings.filter(
      (item) => item.reading_date >= startDate && item.reading_date <= selectedDate
    );
  }, [allReadings, selectedDate, trendRange]);

  const handleDateChange = (newDate) => {
    if (!newDate) return;
    if (newDate > today) {
      setFetchError('Future dates are not allowed.');
      return;
    }
    setFetchError('');
    setSelectedDate(newDate);
  };

  const openAddModal = (preferredSlot) => {
    setFeedback('');
    const firstEmpty =
      TIME_SLOTS.find((s) => !readingsBySlot[s]) || TIME_SLOTS[0];
    setModalState({
      isOpen: true,
      mode: 'add',
      slot: preferredSlot || firstEmpty,
      reading: null,
    });
  };

  const openEditModal = (reading) => {
    setFeedback('');
    setModalState({
      isOpen: true,
      mode: 'edit',
      slot: reading.time_slot,
      reading,
    });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSaveReading = async (payload) => {
    try {
      if (modalState.mode === 'edit' && modalState.reading) {
        await readingsApi.update(modalState.reading.id, payload);
        setFeedback('Reading updated successfully.');
      } else {
        await readingsApi.create(payload);
        setFeedback('Reading added successfully.');
      }

      closeModal();

      if (payload.reading_date !== selectedDate) {
        setSelectedDate(payload.reading_date);
      } else {
        await loadData(selectedDate);
      }
    } catch (error) {
      if (error.status === 401) {
        closeModal();
        handleSessionExpired();
        navigate('/login', { replace: true });
        return;
      }
      throw error;
    }
  };

  const handleDeleteRequestFromModal = (reading) => {
    closeModal();
    setDeleteError('');
    setDeleteTarget(reading);
  };

  const closeDeleteDialog = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setDeleteError('');

    try {
      await readingsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      setFeedback('Reading deleted successfully.');
      await loadData(selectedDate);
    } catch (error) {
      if (error.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
        navigate('/login', { replace: true });
        return;
      }
      setDeleteError(error.message || 'Could not delete reading.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5fbf9]">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Heading + Controls Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0f2b29] sm:text-[32px]">
              Glucose overview
            </h1>
            <p className="mt-0.5 text-sm text-[#627774]">
              {formatLongDate(selectedDate)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
            <DateStepper selectedDate={selectedDate} onChange={handleDateChange} />

            <button
              type="button"
              onClick={() => openAddModal()}
              className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66] focus:ring-offset-1 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add reading
            </button>
          </div>
        </div>

        {/* Inline Feedback / Error */}
        {feedback && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-[#e6f6f2] px-4 py-2.5 text-sm font-medium text-[#006353]"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {feedback}
            </span>
            <button
              type="button"
              onClick={() => setFeedback('')}
              aria-label="Dismiss message"
              className="rounded-lg p-1 hover:bg-emerald-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {fetchError && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700"
          >
            {fetchError}
          </div>
        )}

        {loadingReadings ? (
          <div className="surface-card mt-6 flex items-center justify-center gap-2 rounded-[20px] py-16 text-sm text-[#627774]">
            <Loader2 className="h-5 w-5 animate-spin text-[#007a66]" />
            Loading overview...
          </div>
        ) : (
          <>
            {/* Main 2-Column Overview Grid */}
            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Column: Hero Latest Reading + 3 KPIs */}
              <div className="flex flex-col gap-4 lg:col-span-7">
                {/* Latest Reading Illustrated Hero Card */}
                <section
                  aria-label="Latest reading"
                  className="relative min-h-[192px] overflow-hidden rounded-[22px] border border-[#d6ede6] bg-[#e5f8f2] p-6 shadow-[0_6px_24px_-14px_rgba(0,109,91,0.18)]"
                >
                  {/* Right-aligned scenic sunrise landscape */}
                  <SunriseLandscape
                    variant="banner"
                    className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover opacity-90 sm:w-[88%]"
                  />
                  {/* Soft left-to-right veil so digits always stay super crisp */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#e5f8f2] via-[#e5f8f2]/80 to-transparent sm:via-[#e5f8f2]/55"
                  />

                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0d4a40]">
                      <Droplet
                        className="h-4 w-4 fill-[#007a66] text-[#007a66]"
                        aria-hidden="true"
                      />
                      <span>Latest reading</span>
                    </div>

                    <div className="my-4">
                      {latestReading ? (
                        <div className="flex items-baseline gap-2">
                          <span className="font-display tabular-nums text-[56px] font-extrabold leading-none tracking-tight text-[#0d4a40] sm:text-[64px]">
                            {latestReading.glucose_value}
                          </span>
                          <span className="text-lg font-semibold text-[#1e5c52]">
                            mg/dL
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-2">
                          <span className="font-display text-[52px] font-extrabold leading-none text-[#0d4a40]/60">
                            —
                          </span>
                          <span className="text-sm font-medium text-[#3a635c]">
                            No reading logged
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="text-sm font-medium text-[#225850]">
                      {latestReading
                        ? `${formatSlotLabel(latestReading.time_slot)} • ${formatShortChipDate(
                            latestReading.reading_date
                          )}`
                        : `Select a slot or click Add reading for ${formatShortChipDate(
                            selectedDate
                          )}`}
                    </p>
                  </div>
                </section>

                {/* 3 KPI Stat Cards */}
                <section
                  aria-label="Daily glucose summary"
                  className="grid grid-cols-3 gap-3 sm:gap-4"
                >
                  {/* Average */}
                  <div className="surface-card rounded-[18px] p-3.5 sm:p-5">
                    <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2">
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
                    <div className="mt-2.5 flex flex-wrap items-baseline gap-1 sm:mt-3.5">
                      <span className="font-display tabular-nums text-xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                        {stats.average !== null ? stats.average : '—'}
                      </span>
                      <span className="text-[11px] font-medium text-[#7a908c] sm:text-xs">
                        mg/dL
                      </span>
                    </div>
                  </div>

                  {/* Highest */}
                  <div className="surface-card rounded-[18px] p-3.5 sm:p-5">
                    <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2">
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
                    <div className="mt-2.5 flex flex-wrap items-baseline gap-1 sm:mt-3.5">
                      <span className="font-display tabular-nums text-xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                        {stats.highest !== null ? stats.highest : '—'}
                      </span>
                      <span className="text-[11px] font-medium text-[#7a908c] sm:text-xs">
                        mg/dL
                      </span>
                    </div>
                  </div>

                  {/* Lowest */}
                  <div className="surface-card rounded-[18px] p-3.5 sm:p-5">
                    <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2">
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
                    <div className="mt-2.5 flex flex-wrap items-baseline gap-1 sm:mt-3.5">
                      <span className="font-display tabular-nums text-xl font-extrabold text-[#0f2b29] sm:text-[28px]">
                        {stats.lowest !== null ? stats.lowest : '—'}
                      </span>
                      <span className="text-[11px] font-medium text-[#7a908c] sm:text-xs">
                        mg/dL
                      </span>
                    </div>
                  </div>
                </section>
              </div>

              {/* Right Column: Daily Readings List Card */}
              <section
                aria-label="Daily readings"
                className="surface-card flex flex-col rounded-[22px] p-5 sm:p-6 lg:col-span-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[19px] font-bold tracking-tight text-[#0f2b29]">
                    Daily readings
                  </h2>
                  <span className="tabular-nums rounded-full bg-[#e3f6f1] px-3 py-1 text-xs font-bold text-[#006d5b]">
                    {stats.count} of 4
                  </span>
                </div>

                {/* 4 Discrete Progress Segments */}
                <div
                  className="mt-3.5 grid grid-cols-4 gap-1.5"
                  aria-hidden="true"
                >
                  {TIME_SLOTS.map((slot) => (
                    <span
                      key={slot}
                      className={`h-1.5 rounded-full transition-colors ${
                        readingsBySlot[slot] ? 'bg-[#008972]' : 'bg-[#e6efec]'
                      }`}
                    />
                  ))}
                </div>

                {/* 4 Compact Horizontal Slot Rows */}
                <ul className="mt-4 flex-1 divide-y divide-[#eef4f2]">
                  {TIME_SLOTS.map((slot) => {
                    const reading = readingsBySlot[slot];
                    const style = SLOT_ROW_STYLES[slot];
                    const Icon = style.icon;

                    return (
                      <li
                        key={slot}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-1"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.bg} ${style.color}`}
                            aria-hidden="true"
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="truncate text-sm font-semibold text-[#0f2b29]">
                            {formatSlotLabel(slot)}
                          </span>
                        </div>

                        {reading ? (
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="tabular-nums text-right">
                              <span className="font-display text-lg font-extrabold text-[#0f2b29]">
                                {reading.glucose_value}
                              </span>{' '}
                              <span className="text-[11px] font-medium text-[#7a908c]">
                                mg/dL
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditModal(reading)}
                              aria-label={`Edit ${slot} reading`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6f8581] transition-colors hover:bg-[#edf6f3] hover:text-[#006d5b] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openAddModal(slot)}
                            aria-label={`Add ${slot} reading`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#e3f6f1] px-3 py-1.5 text-xs font-bold text-[#006d5b] transition-colors hover:bg-[#d1eee6] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>

            {/* Bottom Full-Width Glucose Trend Area Chart */}
            <div className="mt-5">
              <DailyAverageChart
                readings={trendReadings}
                rightControl={
                  <div
                    role="group"
                    aria-label="Trend window"
                    className="inline-flex rounded-xl bg-[#eff5f3] p-1"
                  >
                    {[7, 30].map((days) => {
                      const active = trendRange === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setTrendRange(days)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'bg-white text-[#006d5b] shadow-xs'
                              : 'text-[#627774] hover:text-[#0f2b29]'
                          }`}
                        >
                          {days} days
                        </button>
                      );
                    })}
                  </div>
                }
              />
            </div>
          </>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-center text-xs text-[#7a908c] sm:px-6">
        Sweety – Blood Glucose Tracker. Personal record-keeping only; not for
        medical diagnosis or treatment advice.
      </footer>

      <ReadingModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialDate={selectedDate}
        initialSlot={modalState.slot}
        reading={modalState.reading}
        existingSlotsForDate={existingSlotsForDate}
        onSave={handleSaveReading}
        onDeleteRequest={handleDeleteRequestFromModal}
        onClose={closeModal}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        reading={deleteTarget}
        deleting={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteDialog}
      />
    </div>
  );
}

export default DashboardPage;
