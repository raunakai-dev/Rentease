import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookmarkPlus,
  Filter,
  List,
  Map as MapIcon,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import ListingCard from '../components/ListingCard';
import InteractiveMap from '../components/InteractiveMap';
import SkeletonCard from '../components/SkeletonCard';
import api from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import {
  AMENITIES,
  buildListingQuery,
  CITIES,
  FURNISHING_OPTIONS,
  GENDERS,
  OCCUPANCY_OPTIONS,
  PROPERTY_TYPES,
} from '../utils/listings';

export default function BrowsePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState(new Set());
  const [highlightedId, setHighlightedId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [mobileView, setMobileView] = useState('list');
  const [aiQuery, setAiQuery] = useState(searchParams.get('ai') || '');
  const [aiParsed, setAiParsed] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [pendingBounds, setPendingBounds] = useState(null);
  const [searchThisArea, setSearchThisArea] = useState(false);

  const [filters, setFilters] = useState({
    city: searchParams.get('city') || '',
    locality: searchParams.get('locality') || '',
    search: searchParams.get('search') || '',
    minRent: searchParams.get('minRent') || '',
    maxRent: searchParams.get('maxRent') || '',
    maxDeposit: searchParams.get('maxDeposit') || '',
    type: searchParams.get('type') || '',
    furnishing: searchParams.get('furnishing') || '',
    occupancy: searchParams.get('occupancy') || '',
    gender: searchParams.get('gender') || '',
    sourceType: searchParams.get('sourceType') || '',
    amenities: searchParams.getAll('amenities'),
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
  });

  const fetchListings = useCallback(async (activeFilters, boundsOverride = null) => {
    setLoading(true);
    try {
      const params = {
        ...activeFilters,
        limit: 24,
        ...(boundsOverride || {}),
      };
      const { data } = await api.get('/listings', { params });
      setListings(data?.items || data || []);
      setPagination(data?.pagination || { total: (data || []).length, page: 1, pages: 1 });
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const runAiSearch = useCallback(async (queryText) => {
    if (!queryText.trim()) return;
    setAiLoading(true);
    setLoading(true);
    try {
      const { data } = await api.post('/intelligence/ai-search', { query: queryText.trim() });
      setAiParsed(data.parsed);
      setListings(data.items || []);
      setPagination({ total: data.totalMatches || 0, page: 1, pages: 1 });
    } catch {
      setAiParsed(null);
      await fetchListings(filters);
    } finally {
      setAiLoading(false);
      setLoading(false);
    }
  }, []);

  // Run AI search if URL carries ?ai=
  useEffect(() => {
    const initialAi = searchParams.get('ai');
    if (initialAi) {
      setAiQuery(initialAi);
      runAiSearch(initialAi);
    } else {
      fetchListings(filters);
    }
  }, []);

  // Load saved listing IDs
  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    api
      .get('/user/saved')
      .then(({ data }) => setSavedIds(new Set((data || []).map((l) => l._id))))
      .catch(() => {});
  }, [user?.id]);

  const applyFilters = (next) => {
    const updated = { ...filters, ...next, page: next.page || 1 };
    setFilters(updated);
    setAiParsed(null);
    setSearchParams(buildListingQuery(updated));
    fetchListings(updated, searchThisArea ? pendingBounds : null);
  };

  const clearFilters = () => {
    const reset = {
      city: '',
      locality: '',
      search: '',
      minRent: '',
      maxRent: '',
      maxDeposit: '',
      type: '',
      furnishing: '',
      occupancy: '',
      gender: '',
      sourceType: '',
      amenities: [],
      sort: 'newest',
      page: 1,
    };
    setFilters(reset);
    setAiQuery('');
    setAiParsed(null);
    setSearchThisArea(false);
    setPendingBounds(null);
    setSearchParams({});
    fetchListings(reset);
  };

  const toggleAmenity = (amenity) => {
    const next = filters.amenities.includes(amenity)
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];
    applyFilters({ amenities: next });
  };

  const handleToggleSave = async (listingId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/listings/${listingId}/save`);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(listingId);
        else next.delete(listingId);
        return next;
      });
    } catch {
      // ignore
    }
  };

  const handleSaveSearch = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const name = window.prompt('Name this saved search for alerts:', filters.city ? `${filters.city} ${filters.type || 'rentals'}` : 'My rental alert');
    if (!name?.trim()) return;
    try {
      await api.post('/user/saved-searches', { name: name.trim(), filters, priceAlertEnabled: true });
      window.alert('Saved search created! You will receive alerts for matching native listings.');
    } catch {
      window.alert('Could not save search right now.');
    }
  };

  const activeChips = [
    filters.city && { label: filters.city, clear: () => applyFilters({ city: '' }) },
    filters.locality && { label: `Locality: ${filters.locality}`, clear: () => applyFilters({ locality: '' }) },
    filters.type && { label: filters.type, clear: () => applyFilters({ type: '' }) },
    filters.furnishing && { label: filters.furnishing, clear: () => applyFilters({ furnishing: '' }) },
    filters.minRent && { label: `Min ₹${filters.minRent}`, clear: () => applyFilters({ minRent: '' }) },
    filters.maxRent && { label: `Max ₹${filters.maxRent}`, clear: () => applyFilters({ maxRent: '' }) },
    filters.maxDeposit && { label: `Deposit ≤ ₹${filters.maxDeposit}`, clear: () => applyFilters({ maxDeposit: '' }) },
    filters.sourceType && { label: `Source: ${filters.sourceType}`, clear: () => applyFilters({ sourceType: '' }) },
    ...filters.amenities.map((a) => ({ label: a, clear: () => toggleAmenity(a) })),
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      {/* Sticky filter bar */}
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* AI Natural Language input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (aiQuery.trim()) runAiSearch(aiQuery);
              }}
              className="relative flex min-w-[240px] flex-1 items-center"
            >
              <Sparkles className="pointer-events-none absolute left-3 h-4 w-4 text-brand-700" />
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder='Ask naturally: "Furnished PG under 10k in Bengaluru with WiFi"'
                className="input-field py-2 pl-9 pr-24 text-sm"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="absolute right-1.5 rounded-md bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
              >
                {aiLoading ? 'Parsing...' : 'AI Search'}
              </button>
            </form>

            {/* Quick City */}
            <select
              aria-label="Filter by city"
              value={filters.city}
              onChange={(e) => applyFilters({ city: e.target.value })}
              className="input-field w-36 py-2"
            >
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Quick Type */}
            <select
              aria-label="Filter by property type"
              value={filters.type}
              onChange={(e) => applyFilters({ type: e.target.value })}
              className="input-field w-36 py-2"
            >
              <option value="">All types</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((p) => !p)}
              className="btn-secondary py-2 text-xs"
            >
              <Filter className="h-3.5 w-3.5" />
              More Filters
            </button>

            <button
              type="button"
              onClick={handleSaveSearch}
              className="btn-secondary hidden py-2 text-xs sm:inline-flex"
              title="Save current search for alerts"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-brand-700" />
              Save Search
            </button>

            <select
              aria-label="Sort results"
              value={filters.sort}
              onChange={(e) => applyFilters({ sort: e.target.value })}
              className="input-field w-40 py-2"
            >
              <option value="newest">Newest first</option>
              <option value="price-low">Rent: Low to High</option>
              <option value="price-high">Rent: High to Low</option>
              <option value="popular">Most viewed</option>
              <option value="updated">Recently updated</option>
            </select>
          </div>

          {/* Expandable advanced filters */}
          {showFilters && (
            <div className="mt-3 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Locality</label>
                <input
                  type="text"
                  value={filters.locality}
                  onChange={(e) => setFilters((f) => ({ ...f, locality: e.target.value }))}
                  placeholder="e.g. Koramangala"
                  className="input-field py-1.5"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Min Rent (₹)</label>
                <input
                  type="number"
                  value={filters.minRent}
                  onChange={(e) => setFilters((f) => ({ ...f, minRent: e.target.value }))}
                  placeholder="3000"
                  className="input-field py-1.5"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Max Rent (₹)</label>
                <input
                  type="number"
                  value={filters.maxRent}
                  onChange={(e) => setFilters((f) => ({ ...f, maxRent: e.target.value }))}
                  placeholder="25000"
                  className="input-field py-1.5"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Furnishing</label>
                <select
                  value={filters.furnishing}
                  onChange={(e) => setFilters((f) => ({ ...f, furnishing: e.target.value }))}
                  className="input-field py-1.5"
                >
                  <option value="">Any</option>
                  {FURNISHING_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Occupancy</label>
                <select
                  value={filters.occupancy}
                  onChange={(e) => setFilters((f) => ({ ...f, occupancy: e.target.value }))}
                  className="input-field py-1.5"
                >
                  <option value="">Any</option>
                  {OCCUPANCY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Gender Preference</label>
                <select
                  value={filters.gender}
                  onChange={(e) => setFilters((f) => ({ ...f, gender: e.target.value }))}
                  className="input-field py-1.5"
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g === 'Any' ? '' : g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Max Deposit (₹)</label>
                <input
                  type="number"
                  value={filters.maxDeposit}
                  onChange={(e) => setFilters((f) => ({ ...f, maxDeposit: e.target.value }))}
                  placeholder="50000"
                  className="input-field py-1.5"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Listing Source</label>
                <select
                  value={filters.sourceType}
                  onChange={(e) => setFilters((f) => ({ ...f, sourceType: e.target.value }))}
                  className="input-field py-1.5"
                >
                  <option value="">All sources</option>
                  <option value="native">Direct Landlord</option>
                  <option value="external">External Feed</option>
                  <option value="demo">Demo Listings</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    applyFilters(filters);
                    setShowFilters(false);
                  }}
                  className="btn-primary py-2 text-xs"
                >
                  Apply Filters
                </button>
                <button type="button" onClick={clearFilters} className="btn-secondary py-2 text-xs">
                  Clear All
                </button>
              </div>

              <div className="col-span-full border-t border-slate-200 pt-3">
                <p className="mb-2 text-xs font-medium text-slate-600">Amenities</p>
                <div className="flex flex-wrap gap-1.5">
                  {AMENITIES.map((amenity) => {
                    const active = filters.amenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-brand-700 bg-brand-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {amenity}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* AI parsed filter interpretation chips */}
          {aiParsed && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-brand-100 bg-brand-50/70 px-3 py-2 text-xs">
              <span className="font-semibold text-brand-900">
                {aiParsed.mode === 'ai' ? 'AI parsed filters' : 'Smart parsed filters'}:
              </span>
              {aiParsed.city && <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-800 border border-brand-200">City: {aiParsed.city}</span>}
              {aiParsed.locality && <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-800 border border-brand-200">Area: {aiParsed.locality}</span>}
              {aiParsed.type && <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-800 border border-brand-200">{aiParsed.type}</span>}
              {aiParsed.maxRent && <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-800 border border-brand-200">Max ₹{aiParsed.maxRent}</span>}
              {aiParsed.furnishing && <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-800 border border-brand-200 capitalize">{aiParsed.furnishing}</span>}
              {aiParsed.requiredAmenities?.map((a) => (
                <span key={a} className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-800 border border-brand-200">{a}</span>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto font-semibold text-brand-800 hover:underline"
              >
                Reset
              </button>
            </div>
          )}

          {/* Active manual filter chips */}
          {!aiParsed && activeChips.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="ml-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Split-Screen Workspace */}
      <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-600">
            Showing <strong className="text-slate-900">{pagination.total}</strong>{' '}
            {pagination.total === 1 ? 'property' : 'properties'}
          </p>

          {/* Mobile list/map toggle */}
          <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
                mobileView === 'list' ? 'bg-slate-900 text-white' : 'text-slate-700'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
                mobileView === 'map' ? 'bg-slate-900 text-white' : 'text-slate-700'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Listings Grid */}
          <div className={`lg:col-span-7 ${mobileView === 'map' ? 'hidden lg:block' : ''}`}>
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : listings.length === 0 ? (
              <div className="surface-card flex flex-col items-center justify-center p-12 text-center">
                <Search className="h-8 w-8 text-slate-300" />
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                  No properties match these filters
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-600">
                  Try widening your budget, removing an amenity requirement, or exploring another city.
                </p>
                <button type="button" onClick={clearFilters} className="btn-primary mt-5">
                  Reset all filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {listings.map((listing) => (
                    <ListingCard
                      key={listing._id}
                      listing={listing}
                      saved={savedIds.has(listing._id)}
                      onToggleSave={handleToggleSave}
                      onHover={setHighlightedId}
                      highlighted={highlightedId === listing._id}
                    />
                  ))}
                </div>

                {pagination.pages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => applyFilters({ page: pagination.page - 1 })}
                      className="btn-secondary py-2 text-xs"
                    >
                      Previous
                    </button>
                    <span className="px-3 text-xs font-medium text-slate-600">
                      Page {pagination.page} of {pagination.pages}
                    </span>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => applyFilters({ page: pagination.page + 1 })}
                      className="btn-secondary py-2 text-xs"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Interactive Map */}
          <div className={`lg:col-span-5 ${mobileView === 'list' ? 'hidden lg:block' : ''}`}>
            <div className="sticky top-[132px]">
              <InteractiveMap
                listings={listings}
                highlightedId={highlightedId}
                onSelectListing={setHighlightedId}
                onSearchBounds={(b) => setPendingBounds(b)}
                heightClass="h-[calc(100vh-160px)] min-h-[420px]"
              />
              {pendingBounds && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchThisArea(true);
                    fetchListings(filters, pendingBounds);
                  }}
                  className="btn-secondary absolute left-1/2 top-3 z-[400] -translate-x-1/2 py-1.5 text-xs shadow-md"
                >
                  Search this map area
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
