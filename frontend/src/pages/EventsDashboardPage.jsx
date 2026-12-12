import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarX2, CheckCircle2, RefreshCw } from 'lucide-react';
import apiClient, { extractApiError } from '../api/client.js';
import BookingModal from '../components/BookingModal.jsx';
import EventCard from '../components/EventCard.jsx';
import EventFilters from '../components/EventFilters.jsx';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const getRangeError = (filters) => {
  if (
    filters.minPrice !== '' &&
    filters.maxPrice !== '' &&
    Number(filters.minPrice) > Number(filters.maxPrice)
  ) {
    return 'Min price cannot exceed max price';
  }
  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    return 'Start date cannot be after end date';
  }
  return '';
};

export default function EventsDashboardPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(EMPTY_FILTERS);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const rangeError = useMemo(() => getRangeError(filters), [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    if (getRangeError(debouncedFilters)) {
      return undefined;
    }

    let active = true;
    const activeEntries = Object.entries(debouncedFilters).filter(([, v]) => v.trim() !== '');
    const isSearching = activeEntries.length > 0;
    const endpoint = isSearching ? '/events/search' : '/events';
    const params = {
      page,
      limit: 12,
      ...Object.fromEntries(activeEntries.map(([k, v]) => [k, v.trim()])),
    };

    apiClient
      .get(endpoint, { params })
      .then((response) => {
        if (!active) return;
        setEvents(response.data.data || []);
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err, 'Unable to load upcoming events.'));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedFilters, page, reloadKey]);

  const handleFilterChange = useCallback((field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setDebouncedFilters(EMPTY_FILTERS);
    setPage(1);
    setIsLoading(true);
  }, []);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  }, []);

  const handlePageChange = useCallback((nextPage) => {
    setIsLoading(true);
    setPage(nextPage);
  }, []);

  const handleBooked = useCallback((eventId, bookedTickets) => {
    setEvents((prev) =>
      prev.map((item) =>
        item._id === eventId
          ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - bookedTickets) }
          : item
      )
    );
    setSelectedEvent(null);
    setSuccessMessage(
      `Booking confirmed for ${bookedTickets} ticket${bookedTickets > 1 ? 's' : ''}! View details in My Bookings.`
    );
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Upcoming Events</h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse live concerts, conferences, sports, and theatre experiences.
          </p>
        </div>
        {!isLoading && !error && (
          <p className="text-sm text-slate-400">
            Showing <span className="font-semibold text-white">{events.length}</span> of{' '}
            <span className="font-semibold text-white">{pagination.total}</span> upcoming events
          </p>
        )}
      </div>

      <EventFilters
        filters={filters}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
        rangeError={rangeError}
      />

      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="text-xs text-emerald-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {isLoading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              data-testid="event-skeleton"
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
            >
              <div className="h-5 w-24 rounded bg-slate-800 mb-4" />
              <div className="h-6 w-3/4 rounded bg-slate-800 mb-4" />
              <div className="space-y-2.5">
                <div className="h-4 w-1/2 rounded bg-slate-800" />
                <div className="h-4 w-2/3 rounded bg-slate-800" />
                <div className="h-4 w-1/3 rounded bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 px-4 py-2 text-sm font-medium text-rose-100 transition"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && events.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <CalendarX2 className="mx-auto h-10 w-10 text-slate-500 mb-3" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-white">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-400">
            Check back soon or adjust your filters to discover new events.
          </p>
        </div>
      )}

      {!isLoading && !error && events.length > 0 && (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} onBook={setSelectedEvent} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(Math.max(1, page - 1))}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </section>
  );
}
