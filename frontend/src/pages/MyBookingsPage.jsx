import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Calendar, MapPin, RefreshCw, Ticket } from 'lucide-react';
import apiClient, { extractApiError } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { formatCurrency, formatEventDate } from '../utils/formatters.js';

export default function MyBookingsPage() {
  const [renderedAt] = useState(() => Date.now());
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionFeedback, setActionFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    let active = true;

    apiClient
      .get('/bookings/me')
      .then((response) => {
        if (!active) return;
        setBookings(response.data.data || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err, 'Unable to load your bookings.'));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  }, []);

  const canCancelBooking = (booking) =>
    booking.status === 'confirmed' &&
    booking.event?.date &&
    new Date(booking.event.date).getTime() > renderedAt;

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setIsCancelling(true);
    setActionFeedback({ type: '', message: '' });

    try {
      await apiClient.post(`/bookings/${bookingToCancel._id}/cancel`);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === bookingToCancel._id ? { ...item, status: 'cancelled' } : item
        )
      );
      setActionFeedback({
        type: 'success',
        message: 'Booking cancelled and seats returned to event availability.',
      });
      setBookingToCancel(null);
    } catch (err) {
      setActionFeedback({
        type: 'error',
        message: extractApiError(err, 'Unable to cancel booking.'),
      });
      setBookingToCancel(null);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Review your ticket reservations and manage upcoming cancellations.
        </p>
      </div>

      {actionFeedback.message && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
            actionFeedback.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {actionFeedback.message}
        </div>
      )}

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-rose-200 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/20 px-4 py-2 text-sm font-medium text-rose-100"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-500 mb-3" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400 mb-5">
            Explore upcoming events and reserve your tickets.
          </p>
          <Link
            to="/"
            className="inline-flex items-center rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition"
          >
            Browse events
          </Link>
        </div>
      )}

      {!isLoading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            const cancellable = canCancelBooking(booking);

            return (
              <article
                key={booking._id}
                className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-lg flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isConfirmed
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event?.eventCode && (
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                        {booking.event.eventCode}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      Booked {formatEventDate(booking.bookingDate)}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-white">
                    {booking.event?.name || 'Event unavailable'}
                  </h2>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
                    {booking.event?.venue && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-500" aria-hidden="true" />
                        {booking.event.venue}
                      </span>
                    )}
                    {booking.event?.date && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
                        {formatEventDate(booking.event.date)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 border-slate-800 pt-4 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-xs text-slate-400">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-xl font-bold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {cancellable && (
                    <button
                      type="button"
                      onClick={() => setBookingToCancel(booking)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-2 text-sm font-semibold text-rose-300 transition"
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {bookingToCancel && (
        <ConfirmDialog
          title="Cancel booking"
          message={`Are you sure you want to cancel your ${bookingToCancel.tickets} ticket(s) for ${bookingToCancel.event?.name || 'this event'}?`}
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          isBusy={isCancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setBookingToCancel(null)}
        />
      )}
    </section>
  );
}

