import { useState } from 'react';
import { Calendar, MapPin, Tag, Ticket, Users } from 'lucide-react';
import { CATEGORY_STYLES, formatCurrency, formatEventDate } from '../utils/formatters.js';

export default function EventCard({ event, onBook }) {
  const [renderedAt] = useState(() => Date.now());
  const categoryStyle =
    CATEGORY_STYLES[event.category] || 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  const isSoldOut = event.seatsAvailable <= 0;
  const hasStarted = new Date(event.date).getTime() <= renderedAt;
  const isDisabled = isSoldOut || hasStarted;

  let buttonLabel = 'Book tickets';
  let disabledReason = '';
  if (hasStarted) {
    buttonLabel = 'Event started';
    disabledReason = 'Booking is closed because this event has already started';
  } else if (isSoldOut) {
    buttonLabel = 'Sold out';
    disabledReason = 'No seats remaining — this event is sold out';
  }

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-lg transition hover:border-indigo-500/40 hover:bg-slate-900">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${categoryStyle}`}
          >
            <Tag className="h-3 w-3" aria-hidden="true" />
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800/90 px-2 py-0.5 font-mono text-xs text-slate-300">
            {event.eventCode}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition line-clamp-2">
          {event.name}
        </h2>

        <dl className="mt-4 space-y-2 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <dd>{formatEventDate(event.date)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <dd className={isSoldOut ? 'text-rose-400 font-medium' : 'text-emerald-400'}>
              {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-500">Ticket price</p>
          <p className="text-lg font-bold text-white">{formatCurrency(event.ticketPrice)}</p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          title={disabledReason || 'Book tickets for this event'}
          onClick={() => onBook?.(event)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-semibold text-white transition shadow-md shadow-indigo-600/20 disabled:shadow-none"
        >
          <Ticket className="h-4 w-4" aria-hidden="true" />
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
