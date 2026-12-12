import { RotateCcw, Search } from 'lucide-react';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export default function EventFilters({ filters, onChange, onClear, rangeError }) {
  const hasActiveFilters = Object.values(filters).some((value) => value !== '');

  return (
    <div className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="block text-xs font-medium text-slate-400 mb-1.5">
            Search events
          </label>
          <div className="relative">
            <Search
              className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => onChange('name', e.target.value)}
              placeholder="Event name..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-400 mb-1.5">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) => onChange('venue', e.target.value)}
            placeholder="City or arena..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium text-slate-400 mb-1.5"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white capitalize focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="capitalize">
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Min price
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={(e) => onChange('minPrice', e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Max price
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => onChange('maxPrice', e.target.value)}
              placeholder="Any"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-start-date"
            className="block text-xs font-medium text-slate-400 mb-1.5"
          >
            From date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange('startDate', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block text-xs font-medium text-slate-400 mb-1.5"
          >
            To date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange('endDate', e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 flex items-end justify-between gap-4">
          <div className="text-xs text-rose-400 min-h-[1rem]">
            {rangeError && <span>{rangeError}</span>}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

