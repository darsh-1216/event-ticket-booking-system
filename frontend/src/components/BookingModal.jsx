import { useEffect, useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import apiClient, { extractApiError } from '../api/client.js';
import { formatCurrency, formatEventDate } from '../utils/formatters.js';

export default function BookingModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isSubmitting]);

  if (!event) return null;

  const maxSeats = Math.max(1, event.seatsAvailable);
  const totalCost = (event.ticketPrice || 0) * tickets;

  const updateTickets = (next) => {
    const clamped = Math.min(maxSeats, Math.max(1, Number(next) || 1));
    setTickets(clamped);
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const response = await apiClient.post(`/events/${event._id}/book`, { tickets });
      onBooked(event._id, tickets, response.data.data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to complete booking.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="booking-modal-title" className="text-lg font-bold text-white">
                Book Tickets
              </h2>
              <p className="text-xs text-slate-400">{event.eventCode}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close booking dialog"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 mb-5 space-y-1">
          <p className="font-semibold text-white">{event.name}</p>
          <p className="text-sm text-slate-400">{event.venue}</p>
          <p className="text-xs text-slate-500">{formatEventDate(event.date)}</p>
          <p className="text-xs text-emerald-400 pt-1">
            {event.seatsAvailable} seats currently available
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-5">
          <div>
            <label
              htmlFor="ticket-quantity"
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              Number of tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => updateTickets(tickets - 1)}
                disabled={tickets <= 1 || isSubmitting}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxSeats}
                value={tickets}
                onChange={(e) => updateTickets(e.target.value)}
                className="w-24 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-center text-base font-semibold text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => updateTickets(tickets + 1)}
                disabled={tickets >= maxSeats || isSubmitting}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3">
            <div>
              <p className="text-xs text-slate-400">
                {tickets} &times; {formatCurrency(event.ticketPrice)}
              </p>
              <p className="text-sm font-medium text-slate-200">Total price</p>
            </div>
            <p data-testid="booking-total" className="text-xl font-bold text-indigo-300">
              {formatCurrency(totalCost)}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition"
            >
              {isSubmitting ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

