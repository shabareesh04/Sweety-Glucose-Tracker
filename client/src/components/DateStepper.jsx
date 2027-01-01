import { useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatShortChipDate,
  getLocalTodayString,
  shiftLocalDate,
} from '../utils/dateUtils';

function DateStepper({ selectedDate, onChange, disableFuture = true }) {
  const inputRef = useRef(null);
  const today = getLocalTodayString();
  const isToday = selectedDate === today;

  const openPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
      } catch {
        el.focus();
      }
    } else {
      el.focus();
      el.click();
    }
  };

  return (
    <div className="inline-flex h-10 items-center rounded-xl border border-[#e2eeea] bg-white px-1 shadow-xs">
      <button
        type="button"
        onClick={() => onChange(shiftLocalDate(selectedDate, -1))}
        aria-label="Previous day"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4a625e] transition-colors hover:bg-[#eef7f4] hover:text-[#006d5b] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div className="relative flex items-center">
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold text-[#0f2b29] transition-colors hover:bg-[#eef7f4] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
        >
          <Calendar className="h-4 w-4 text-[#007a66]" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {isToday ? 'Today' : formatShortChipDate(selectedDate)}
          </span>
        </button>

        {/* Native date picker hidden visually but anchored for reliable popup positioning */}
        <input
          ref={inputRef}
          type="date"
          aria-label="Select date"
          max={disableFuture ? today : undefined}
          value={selectedDate}
          onChange={(event) => {
            if (event.target.value) onChange(event.target.value);
          }}
          tabIndex={-1}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
      </div>

      <button
        type="button"
        onClick={() => onChange(shiftLocalDate(selectedDate, 1))}
        disabled={disableFuture && isToday}
        aria-label="Next day"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4a625e] transition-colors hover:bg-[#eef7f4] hover:text-[#006d5b] focus:outline-none focus:ring-2 focus:ring-[#007a66] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export default DateStepper;
