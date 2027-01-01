import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { readingsApi } from '../services/api';
import {
  formatLongDate,
  getLocalTodayString,
} from '../utils/dateUtils';
import { formatSlotLabel, TIME_SLOTS } from '../utils/validation';
import AppHeader from '../components/AppHeader';
import ReadingModal from '../components/ReadingModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

const SLOT_BADGE_STYLES = {
  'Morning fasting': 'bg-[#fff2e6] text-[#c95d1d]',
  'After breakfast': 'bg-[#fff6dc] text-[#a8710b]',
  'After lunch': 'bg-[#e6f6f2] text-[#006d5b]',
  'After dinner': 'bg-[#efeefe] text-[#534ab8]',
};

function LogbookPage() {
  const { handleSessionExpired } = useAuth();
  const navigate = useNavigate();

  const today = getLocalTodayString();
  const [readings, setReadings] = useState([]);
  const [slotFilter, setSlotFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    reading: null,
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await readingsApi.getAll();
      setReadings(Array.isArray(data.readings) ? data.readings : []);
    } catch (err) {
      if (err.status === 401) {
        handleSessionExpired();
        navigate('/login', { replace: true });
        return;
      }
      setError(err.message || 'Could not load logbook.');
    } finally {
      setLoading(false);
    }
  }, [handleSessionExpired, navigate]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const filteredReadings = useMemo(() => {
    if (slotFilter === 'ALL') return readings;
    return readings.filter((r) => r.time_slot === slotFilter);
  }, [readings, slotFilter]);

  const groupedByDate = useMemo(() => {
    const map = new Map();
    for (const r of filteredReadings) {
      if (!map.has(r.reading_date)) {
        map.set(r.reading_date, []);
      }
      map.get(r.reading_date).push(r);
    }
    return Array.from(map.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [filteredReadings]);

  const handleSave = async (payload) => {
    try {
      if (modalState.mode === 'edit' && modalState.reading) {
        await readingsApi.update(modalState.reading.id, payload);
        setFeedback('Reading updated successfully.');
      } else {
        await readingsApi.create(payload);
        setFeedback('Reading added successfully.');
      }
      setModalState({ isOpen: false, mode: 'add', reading: null });
      await loadReadings();
    } catch (err) {
      if (err.status === 401) {
        setModalState({ isOpen: false, mode: 'add', reading: null });
        handleSessionExpired();
        navigate('/login', { replace: true });
        return;
      }
      throw err;
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await readingsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      setFeedback('Reading deleted successfully.');
      await loadReadings();
    } catch (err) {
      if (err.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
        navigate('/login', { replace: true });
        return;
      }
      setDeleteError(err.message || 'Could not delete reading.');
    } finally {
      setDeleting(false);
    }
  };

  const activeDateSlots = useMemo(() => {
    if (modalState.mode !== 'edit' || !modalState.reading) return [];
    return readings
      .filter((r) => r.reading_date === modalState.reading.reading_date)
      .map((r) => r.time_slot);
  }, [modalState, readings]);

  return (
    <div className="min-h-screen bg-[#f5fbf9]">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0f2b29] sm:text-[32px]">
              Logbook
            </h1>
            <p className="mt-0.5 text-sm text-[#627774]">
              All your saved blood glucose readings, organized by date.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setFeedback('');
              setModalState({ isOpen: true, mode: 'add', reading: null });
            }}
            className="btn-primary inline-flex h-10 w-fit items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66] focus:ring-offset-1 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add reading
          </button>
        </div>

        {/* Slot Filter Chips */}
        <div className="mt-5 flex flex-wrap gap-2">
          {['ALL', ...TIME_SLOTS].map((slot) => {
            const active = slotFilter === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => setSlotFilter(slot)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#007a66] text-white'
                    : 'border border-[#e2eeea] bg-white text-[#4f6662] hover:bg-[#e3f6f1] hover:text-[#006d5b]'
                }`}
              >
                {slot === 'ALL' ? 'All slots' : formatSlotLabel(slot)}
              </button>
            );
          })}
        </div>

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

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="surface-card mt-6 flex items-center justify-center gap-2 rounded-[20px] py-16 text-sm text-[#627774]">
            <Loader2 className="h-5 w-5 animate-spin text-[#007a66]" />
            Loading logbook...
          </div>
        ) : groupedByDate.length === 0 ? (
          <div className="surface-card mt-6 flex flex-col items-center justify-center rounded-[20px] px-6 py-16 text-center">
            <BookOpen className="h-8 w-8 text-[#007a66]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#0f2b29]">
              No readings match this view.
            </p>
            <p className="mt-1 text-xs text-[#627774]">
              Click Add reading to record a blood glucose check.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {groupedByDate.map(([dateStr, items]) => (
              <section
                key={dateStr}
                className="surface-card overflow-hidden rounded-[20px]"
              >
                <div className="flex items-center justify-between border-b border-[#eef4f2] bg-[#f8fcfa] px-5 py-3">
                  <h2 className="text-sm font-bold text-[#0f2b29]">
                    {formatLongDate(dateStr)}
                  </h2>
                  <span className="tabular-nums rounded-full bg-[#e3f6f1] px-2.5 py-0.5 text-xs font-bold text-[#006d5b]">
                    {items.length} {items.length === 1 ? 'reading' : 'readings'}
                  </span>
                </div>

                <ul className="divide-y divide-[#eef4f2]">
                  {items.map((reading) => (
                    <li
                      key={reading.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          SLOT_BADGE_STYLES[reading.time_slot] ||
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {formatSlotLabel(reading.time_slot)}
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="tabular-nums">
                          <span className="font-display text-lg font-extrabold text-[#0f2b29]">
                            {reading.glucose_value}
                          </span>{' '}
                          <span className="text-xs font-medium text-[#7a908c]">
                            mg/dL
                          </span>
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback('');
                              setModalState({
                                isOpen: true,
                                mode: 'edit',
                                reading,
                              });
                            }}
                            aria-label={`Edit ${reading.time_slot} on ${reading.reading_date}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#627774] hover:bg-[#e3f6f1] hover:text-[#006d5b] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget(reading);
                            }}
                            aria-label={`Delete ${reading.time_slot} on ${reading.reading_date}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#627774] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-center text-xs text-[#7a908c] sm:px-6">
        Sweety – Blood Glucose Tracker. Personal record-keeping only; not for
        medical diagnosis or treatment advice.
      </footer>

      <ReadingModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialDate={modalState.reading?.reading_date || today}
        initialSlot={modalState.reading?.time_slot || TIME_SLOTS[0]}
        reading={modalState.reading}
        existingSlotsForDate={activeDateSlots}
        onSave={handleSave}
        onDeleteRequest={(r) => {
          setModalState({ isOpen: false, mode: 'add', reading: null });
          setDeleteError('');
          setDeleteTarget(r);
        }}
        onClose={() => setModalState({ isOpen: false, mode: 'add', reading: null })}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        reading={deleteTarget}
        deleting={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default LogbookPage;
