import { useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import apiClient, { extractApiError } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { formatCurrency, formatEventDate } from '../utils/formatters.js';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const INITIAL_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  date: '',
  ticketPrice: '0',
  seatsAvailable: '50',
};

const toDateTimeLocal = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [eventToDelete, setEventToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [seatTarget, setSeatTarget] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState('');
  const [isAddingSeats, setIsAddingSeats] = useState(false);

  useEffect(() => {
    let active = true;

    apiClient
      .get('/events', { params: { page: 1, limit: 50 } })
      .then((res) => {
        if (!active) return;
        setEvents(res.data.data || []);
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({ type: 'error', message: extractApiError(err, 'Unable to load events.') });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const validateForm = () => {
    const errors = {};
    if (form.eventCode.trim().length < 2) {
      errors.eventCode = 'Event code is required (min 2 chars)';
    }
    if (form.name.trim().length < 2) {
      errors.name = 'Event name is required (min 2 chars)';
    }
    if (form.venue.trim().length < 2) {
      errors.venue = 'Venue is required (min 2 chars)';
    }
    if (!form.date || Number.isNaN(Date.parse(form.date))) {
      errors.date = 'Valid future date & time is required';
    } else if (new Date(form.date).getTime() <= Date.now()) {
      errors.date = 'Event date must be in the future';
    }
    const price = Number(form.ticketPrice);
    if (form.ticketPrice === '' || Number.isNaN(price) || price < 0) {
      errors.ticketPrice = 'Ticket price must be 0 or greater';
    }
    const seats = Number(form.seatsAvailable);
    if (
      form.seatsAvailable === '' ||
      Number.isNaN(seats) ||
      !Number.isInteger(seats) ||
      seats < 0
    ) {
      errors.seatsAvailable = 'Seats must be a whole number >= 0';
    }
    return errors;
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setFieldErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      eventCode: form.eventCode.trim().toUpperCase(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      date: new Date(form.date).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    setIsSaving(true);
    try {
      if (editingId) {
        const res = await apiClient.put(`/events/${editingId}`, payload);
        setEvents((prev) => prev.map((ev) => (ev._id === editingId ? res.data.data : ev)));
        setFeedback({ type: 'success', message: 'Event updated successfully.' });
      } else {
        const res = await apiClient.post('/events', payload);
        setEvents((prev) => [res.data.data, ...prev]);
        setFeedback({ type: 'success', message: 'Event created successfully.' });
      }
      resetForm();
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiError(err, 'Unable to save event.') });
    } finally {
      setIsSaving(false);
    }
  };

  const startEdit = (event) => {
    setEditingId(event._id);
    setFieldErrors({});
    setFeedback({ type: '', message: '' });
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: toDateTimeLocal(event.date),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleAddSeatsSubmit = async (e) => {
    e.preventDefault();
    if (!seatTarget) return;
    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count < 1) {
      setFeedback({ type: 'error', message: 'Seats to add must be a whole number >= 1.' });
      return;
    }

    setIsAddingSeats(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await apiClient.post(`/events/${seatTarget._id}/add-seats`, { seats: count });
      setEvents((prev) => prev.map((ev) => (ev._id === seatTarget._id ? res.data.data : ev)));
      setFeedback({ type: 'success', message: `Added ${count} seats to ${seatTarget.name}.` });
      setSeatTarget(null);
      setSeatsToAdd('');
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiError(err, 'Unable to add seats.') });
    } finally {
      setIsAddingSeats(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!eventToDelete) return;
    setIsDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await apiClient.delete(`/events/${eventToDelete._id}`);
      setEvents((prev) => prev.filter((ev) => ev._id !== eventToDelete._id));
      if (editingId === eventToDelete._id) {
        resetForm();
      }
      setFeedback({ type: 'success', message: 'Event deleted successfully.' });
      setEventToDelete(null);
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiError(err, 'Unable to delete event.') });
      setEventToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Admin Event Management</h1>
          <p className="text-sm text-slate-400">
            Create, edit, allocate seats, or remove upcoming events.
          </p>
        </div>
      </div>

      {feedback.message && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Event' : 'Create New Event'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-event-code"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Event code
                </label>
                <input
                  id="admin-event-code"
                  type="text"
                  value={form.eventCode}
                  onChange={(e) => setForm((p) => ({ ...p, eventCode: e.target.value }))}
                  placeholder="EVT-2026-01"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white uppercase focus:border-indigo-500 focus:outline-none"
                />
                {fieldErrors.eventCode && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.eventCode}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-category"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Category
                </label>
                <select
                  id="admin-category"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white capitalize focus:border-indigo-500 focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="capitalize">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-event-name"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Event name
              </label>
              <input
                id="admin-event-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Summer Music Festival"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {fieldErrors.name && <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>}
            </div>

            <div>
              <label
                htmlFor="admin-venue"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Venue
              </label>
              <input
                id="admin-venue"
                type="text"
                value={form.venue}
                onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                placeholder="Madison Arena"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {fieldErrors.venue && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.venue}</p>
              )}
            </div>

            <div>
              <label htmlFor="admin-date" className="block text-xs font-medium text-slate-300 mb-1">
                Date &amp; time
              </label>
              <input
                id="admin-date"
                type="datetime-local"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              {fieldErrors.date && <p className="mt-1 text-xs text-rose-400">{fieldErrors.date}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-price"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Ticket price ($)
                </label>
                <input
                  id="admin-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.ticketPrice}
                  onChange={(e) => setForm((p) => ({ ...p, ticketPrice: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
                {fieldErrors.ticketPrice && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.ticketPrice}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-seats"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Seats available
                </label>
                <input
                  id="admin-seats"
                  type="number"
                  min="0"
                  step="1"
                  value={form.seatsAvailable}
                  onChange={(e) => setForm((p) => ({ ...p, seatsAvailable: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
                {fieldErrors.seatsAvailable && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.seatsAvailable}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {isSaving ? 'Saving...' : editingId ? 'Save changes' : 'Create event'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {seatTarget && (
            <form
              onSubmit={handleAddSeatsSubmit}
              className="rounded-2xl border border-indigo-500/40 bg-indigo-950/30 p-5 flex flex-wrap items-end gap-4"
            >
              <div className="flex-1 min-w-[180px]">
                <label
                  htmlFor="add-seats-input"
                  className="block text-xs font-medium text-indigo-200 mb-1"
                >
                  Seats to add for {seatTarget.name}
                </label>
                <input
                  id="add-seats-input"
                  type="number"
                  min="1"
                  step="1"
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full rounded-xl border border-indigo-500/40 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isAddingSeats}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white"
                >
                  {isAddingSeats ? 'Adding...' : 'Confirm add seats'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSeatTarget(null);
                    setSeatsToAdd('');
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-slate-400">
              No upcoming events yet. Create one using the form.
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <div
                  key={event._id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                        {event.eventCode}
                      </span>
                      <span className="text-xs capitalize text-indigo-300">{event.category}</span>
                    </div>
                    <h3 className="font-semibold text-white">{event.name}</h3>
                    <p className="text-xs text-slate-400">
                      {event.venue} &middot; {formatEventDate(event.date)}
                    </p>
                    <p className="text-xs text-slate-300">
                      {formatCurrency(event.ticketPrice)} &middot; {event.seatsAvailable} seats
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(event)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSeatTarget(event);
                        setSeatsToAdd('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-xs font-medium text-indigo-300"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add seats
                    </button>
                    <button
                      type="button"
                      onClick={() => setEventToDelete(event)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {eventToDelete && (
        <ConfirmDialog
          title="Delete event"
          message={`Delete "${eventToDelete.name}" (${eventToDelete.eventCode})? Events with confirmed bookings cannot be deleted.`}
          confirmLabel="Confirm delete"
          cancelLabel="Keep event"
          isBusy={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setEventToDelete(null)}
        />
      )}
    </section>
  );
}

