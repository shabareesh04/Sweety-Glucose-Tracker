import { useEffect, useState } from 'react';
import { Coffee, Loader2, Moon, Sun, Sunrise, Trash2, X } from 'lucide-react';
import { getLocalTodayString } from '../utils/dateUtils';
import {
  formatSlotLabel,
  TIME_SLOTS,
  validateReading,
} from '../utils/validation';

const SLOT_ICONS = {
  'Morning fasting': { icon: Sunrise, color: 'text-orange-500' },
  'After breakfast': { icon: Coffee, color: 'text-amber-600' },
  'After lunch': { icon: Sun, color: 'text-teal-600' },
  'After dinner': { icon: Moon, color: 'text-indigo-500' },
};

function ReadingModal({
  isOpen,
  mode,
  initialDate,
  initialSlot,
  reading,
  existingSlotsForDate,
  onSave,
  onDeleteRequest,
  onClose,
}) {
  const isEditing = mode === 'edit';
  const today = getLocalTodayString();

  const [readingDate, setReadingDate] = useState(initialDate || today);
  const [timeSlot, setTimeSlot] = useState(initialSlot || TIME_SLOTS[0]);
  const [glucoseValue, setGlucoseValue] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (isEditing && reading) {
      setReadingDate(reading.reading_date);
      setTimeSlot(reading.time_slot);
      setGlucoseValue(String(reading.glucose_value));
    } else {
      setReadingDate(initialDate || today);
      setTimeSlot(initialSlot || TIME_SLOTS[0]);
      setGlucoseValue('');
    }
    setFieldErrors({});
    setSubmitError('');
    setSaving(false);
  }, [isOpen, isEditing, reading, initialDate, initialSlot, today]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const validationErrors = validateReading({
      reading_date: readingDate,
      time_slot: timeSlot,
      glucose_value: glucoseValue,
    });

    if (!validationErrors.reading_date && !validationErrors.time_slot) {
      const sameDateAsLoaded = readingDate === initialDate;
      const occupiedOtherSlots = (
        sameDateAsLoaded ? existingSlotsForDate : []
      ).filter((slot) => !(isEditing && reading && slot === reading.time_slot));

      if (occupiedOtherSlots.includes(timeSlot)) {
        validationErrors.time_slot = `A reading for ${formatSlotLabel(
          timeSlot
        )} already exists on this date.`;
      } else if (!isEditing && occupiedOtherSlots.length >= 4) {
        validationErrors.time_slot = 'Maximum of 4 readings allowed per day.';
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);

    try {
      await onSave({
        reading_date: readingDate,
        time_slot: timeSlot,
        glucose_value: Number(glucoseValue.trim()),
      });
    } catch (error) {
      setSubmitError(error.message || 'Could not save reading.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c2d28]/35 p-4 backdrop-blur-[5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-[440px] rounded-[24px] border border-[#e2eeea] bg-white p-6 shadow-[0_24px_70px_-20px_rgba(12,45,40,0.3)] sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="reading-modal-title"
            className="text-xl font-extrabold tracking-tight text-[#0f2b29]"
          >
            {isEditing ? 'Edit reading' : 'Add reading'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[#7a908c] transition-colors hover:bg-[#f0f7f5] hover:text-[#0f2b29] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Date */}
          <div>
            <label
              htmlFor="reading-date"
              className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
            >
              Date
            </label>
            <input
              id="reading-date"
              type="date"
              max={today}
              value={readingDate}
              onChange={(event) => {
                setReadingDate(event.target.value);
                setFieldErrors((prev) => ({ ...prev, reading_date: '' }));
              }}
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium text-[#0f2b29] transition-colors focus:outline-none focus:ring-2 focus:ring-[#007a66]/25 ${
                fieldErrors.reading_date
                  ? 'border-rose-400 bg-rose-50/40'
                  : 'border-[#d5e3df] bg-white focus:border-[#007a66]'
              }`}
              required
            />
            {fieldErrors.reading_date && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.reading_date}
              </p>
            )}
          </div>

          {/* 2x2 Time Slot Icon Grid */}
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#0f2b29]">
              Time slot
            </span>
            <div
              role="radiogroup"
              aria-label="Time slot"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {TIME_SLOTS.map((slot) => {
                const isSelected = timeSlot === slot;
                const { icon: Icon, color } = SLOT_ICONS[slot];
                return (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setTimeSlot(slot);
                      setFieldErrors((prev) => ({ ...prev, time_slot: '' }));
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66]/30 cursor-pointer ${
                      isSelected
                        ? 'border-[#007a66] bg-[#f1faf7] text-[#006353] ring-1 ring-[#007a66]'
                        : 'border-[#e2eeea] bg-white text-[#2f4743] hover:border-[#b9d9d0] hover:bg-[#f8fcfa]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                    <span className="truncate">{formatSlotLabel(slot)}</span>
                  </button>
                );
              })}
            </div>
            {fieldErrors.time_slot && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {fieldErrors.time_slot}
              </p>
            )}
          </div>

          {/* Glucose Value */}
          <div>
            <label
              htmlFor="glucose-value"
              className="mb-1.5 block text-sm font-semibold text-[#0f2b29]"
            >
              Glucose value
            </label>
            <div className="relative">
              <input
                id="glucose-value"
                type="number"
                inputMode="numeric"
                min={40}
                max={600}
                step={1}
                placeholder="e.g., 112"
                value={glucoseValue}
                onChange={(event) => {
                  setGlucoseValue(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, glucose_value: '' }));
                }}
                autoFocus
                className={`tabular-nums w-full rounded-xl border px-3.5 py-2.5 pr-16 text-sm font-semibold text-[#0f2b29] transition-colors focus:outline-none focus:ring-2 focus:ring-[#007a66]/25 ${
                  fieldErrors.glucose_value
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-[#d5e3df] bg-white focus:border-[#007a66]'
                }`}
                required
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[#627774]">
                mg/dL
              </span>
            </div>
            {fieldErrors.glucose_value ? (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.glucose_value}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#7a908c]">
                Enter a whole number from 40 to 600.
              </p>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-2.5 pt-2">
            <div>
              {isEditing && reading && onDeleteRequest && (
                <button
                  type="button"
                  onClick={() => onDeleteRequest(reading)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl border border-[#d5e3df] bg-white px-4 py-2.5 text-sm font-semibold text-[#0f2b29] transition-colors hover:bg-[#f4faf8] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all focus:outline-none focus:ring-2 focus:ring-[#007a66] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditing ? 'Save changes' : 'Save reading'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReadingModal;
