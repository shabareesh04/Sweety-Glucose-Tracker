import { Coffee, Moon, Pencil, Plus, Sun, Sunrise, Trash2 } from 'lucide-react';

// Visual icon and cohesive accent per daily reading slot
const SLOT_STYLES = {
  'Morning fasting': {
    icon: Sunrise,
    hint: 'Before your first meal',
    badgeClass: 'bg-amber-50 text-amber-600 border-amber-200/70',
    accentBar: 'from-amber-400 to-amber-500',
    dotClass: 'bg-amber-500',
  },
  'After breakfast': {
    icon: Coffee,
    hint: 'Post-breakfast check',
    badgeClass: 'bg-teal-50 text-teal-600 border-teal-200/70',
    accentBar: 'from-teal-400 to-teal-600',
    dotClass: 'bg-teal-500',
  },
  'After lunch': {
    icon: Sun,
    hint: 'Post-lunch check',
    badgeClass: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
    accentBar: 'from-emerald-400 to-emerald-600',
    dotClass: 'bg-emerald-500',
  },
  'After dinner': {
    icon: Moon,
    hint: 'Post-dinner check',
    badgeClass: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
    accentBar: 'from-indigo-400 to-indigo-600',
    dotClass: 'bg-indigo-500',
  },
};

function ReadingCard({ slot, reading, onAdd, onEdit, onDelete }) {
  const config = SLOT_STYLES[slot] || {
    icon: Sun,
    hint: 'Daily check',
    badgeClass: 'bg-teal-50 text-teal-600 border-teal-200/70',
    accentBar: 'from-teal-400 to-teal-600',
    dotClass: 'bg-teal-500',
  };
  const Icon = config.icon;

  return (
    <article className="surface-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      {/* Subtle top accent bar when logged */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${
          reading ? `bg-gradient-to-r ${config.accentBar}` : 'bg-slate-100'
        }`}
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${config.badgeClass}`}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">{slot}</h3>
            <p className="text-xs text-slate-500">{config.hint}</p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            reading
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              reading ? config.dotClass : 'bg-slate-400'
            }`}
          />
          {reading ? 'Logged' : 'Empty'}
        </span>
      </div>

      {/* Reading value or empty state */}
      <div className="my-6 flex min-h-[56px] items-center">
        {reading ? (
          <div className="flex items-baseline gap-2.5">
            <span className="font-display tabular-nums text-[40px] font-extrabold leading-none tracking-tight text-slate-900">
              {reading.glucose_value}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
              mg/dL
            </span>
          </div>
        ) : (
          <div className="flex w-full items-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3.5">
            <p className="text-sm text-slate-400">
              No reading logged for this time slot yet.
            </p>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2.5 border-t border-slate-100 pt-4">
        {reading ? (
          <>
            <button
              type="button"
              onClick={() => onEdit(reading)}
              aria-label={`Edit ${slot} reading`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-teal-800 transition-colors hover:border-teal-200 hover:bg-teal-50/80 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(reading)}
              aria-label={`Delete ${slot} reading`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-white px-3 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(slot)}
            aria-label={`Add ${slot} reading`}
            className="btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Reading
          </button>
        )}
      </div>
    </article>
  );
}

export default ReadingCard;
