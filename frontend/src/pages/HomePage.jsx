import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building,
  CheckCircle2,
  MapPin,
  Search,
  Sparkles,
  TrendingDown,
  CalendarClock,
  MessageSquare,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ListingCard from '../components/ListingCard';
import SkeletonCard from '../components/SkeletonCard';
import api from '../utils/api';
import { CITIES, formatCurrency, PROPERTY_TYPES } from '../utils/listings';
import { useAuth } from '../hooks/useAuth';

const AI_EXAMPLES = [
  'Furnished PG under 10k in Bengaluru with WiFi and AC',
  '2BHK apartment in Lucknow under 18000 with parking',
  'PG near SRM University under 8000',
];

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cityInput, setCityInput] = useState('');
  const [aiMode, setAiMode] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [featured, setFeatured] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recMeta, setRecMeta] = useState({ isPersonalized: false, formula: '' });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState(new Set());

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [listingsRes, statsRes, recRes] = await Promise.all([
          api.get('/listings', { params: { featured: 'true', sort: 'newest' } }),
          api.get('/listings/stats').catch(() => ({ data: null })),
          api.get('/intelligence/recommendations', { params: { limit: 4 } }).catch(() => ({ data: null })),
        ]);

        const items = listingsRes.data?.items || listingsRes.data || [];
        setFeatured(items.slice(0, 8));
        if (statsRes?.data) setStats(statsRes.data);
        if (recRes?.data?.items) {
          setRecommendations(recRes.data.items);
          setRecMeta({
            isPersonalized: recRes.data.isPersonalized,
            formula: recRes.data.formula,
          });
        }
      } catch {
        setFeatured([]);
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    api
      .get('/user/saved')
      .then(({ data }) => {
        setSavedIds(new Set((data || []).map((l) => l._id)));
      })
      .catch(() => {});
  }, [user?.id]);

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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (aiMode && queryText.trim()) {
      navigate(`/browse?ai=${encodeURIComponent(queryText.trim())}`);
      return;
    }
    const params = new URLSearchParams();
    if (cityInput) params.set('city', cityInput);
    if (queryText.trim()) params.set('search', queryText.trim());
    navigate(`/browse${params.toString() ? `?${params}` : ''}`);
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      {/* Hero Section */}
      <section className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
                <Sparkles className="h-3.5 w-3.5" />
                Geospatial search · AI natural-language filters · Real-time chat
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] text-slate-900 sm:text-5xl">
                Find a rental that fits your budget, commute, and routine.
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Browse PGs, private rooms, studios, and family apartments across 8 Indian cities
                with transparent move-in costs, comparable rent insights, and direct visit booking.
              </p>

              {/* Search Box */}
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-card-hover">
                <div className="mb-3 flex items-center gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => setAiMode(false)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      !aiMode ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Standard Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiMode(true)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      aiMode ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-800 hover:bg-brand-100'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Natural-Language AI Search
                  </button>
                </div>

                <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2.5 sm:flex-row">
                  {!aiMode && (
                    <select
                      aria-label="City"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      className="input-field sm:w-44"
                    >
                      <option value="">All cities</option>
                      {CITIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  )}

                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={queryText}
                      onChange={(e) => setQueryText(e.target.value)}
                      placeholder={
                        aiMode
                          ? 'Try: "Furnished PG under 8000 near SRM University with WiFi"'
                          : 'Search locality, street, or property title'
                      }
                      className="input-field pl-9"
                    />
                  </div>

                  <button type="submit" className="btn-primary shrink-0 px-6">
                    {aiMode ? 'Smart Search' : 'Search'}
                  </button>
                </form>

                {aiMode && (
                  <div className="mt-3 flex flex-wrap gap-1.5 px-1">
                    {AI_EXAMPLES.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => navigate(`/browse?ai=${encodeURIComponent(ex)}`)}
                        className="rounded-md bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-brand-50 hover:text-brand-800 border border-slate-200/70"
                      >
                        “{ex}”
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Honest DB-backed stats */}
              {stats && (
                <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-slate-100 pt-6">
                  <div>
                    <p className="font-display text-2xl font-extrabold text-slate-900">
                      {stats.activeTotal}
                    </p>
                    <p className="text-xs text-slate-500">Active listings in database</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold text-slate-900">
                      {stats.cities?.length || 0}
                    </p>
                    <p className="text-xs text-slate-500">Cities covered</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold text-slate-900">
                      {stats.nativeCount}
                    </p>
                    <p className="text-xs text-slate-500">Direct landlord listings</p>
                  </div>
                  {stats.demoCount > 0 && (
                    <div>
                      <p className="font-display text-2xl font-extrabold text-amber-700">
                        {stats.demoCount}
                      </p>
                      <p className="text-xs text-slate-500">Clearly labelled demo records</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right editorial photo grid */}
            <div className="hidden lg:col-span-5 lg:grid lg:grid-cols-2 lg:gap-4">
              <div className="space-y-4 pt-8">
                <img
                  src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=700&q=80"
                  alt="Modern furnished living room apartment"
                  className="h-56 w-full rounded-2xl object-cover shadow-card"
                />
                <div className="rounded-xl border border-slate-200 bg-canvas p-4">
                  <div className="flex items-center gap-2 text-brand-700">
                    <TrendingDown className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Price Intelligence</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">
                    Compare asking rents against locality medians
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
                  <div className="flex items-center gap-2 text-brand-500">
                    <CalendarClock className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Visit Booking</span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-slate-100">
                    Request tour slots and chat directly with landlords in real time.
                  </p>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=700&q=80"
                  alt="Bright sunlit bedroom interior"
                  className="h-64 w-full rounded-2xl object-cover shadow-card"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Property Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Browse by property type</h2>
            <p className="mt-1 text-sm text-slate-600">
              Jump directly to the configuration that suits your stay.
            </p>
          </div>
          <Link to="/browse" className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:underline sm:inline-flex">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {PROPERTY_TYPES.slice(0, 8).map((type) => {
            const countObj = stats?.types?.find((t) => t.type === type);
            return (
              <Link
                key={type}
                to={`/browse?type=${encodeURIComponent(type)}`}
                className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-3.5 shadow-card transition hover:border-brand-600 hover:shadow-card-hover"
              >
                <Building className="h-4 w-4 text-brand-700" />
                <span className="mt-2.5 text-sm font-semibold text-slate-900">{type}</span>
                {countObj && (
                  <span className="mt-0.5 text-[11px] text-slate-500">{countObj.count} listed</span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Personalized Recommendations */}
      {recommendations.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {recMeta.isPersonalized ? 'Recommended for you' : 'Explore trending listings'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{recMeta.formula}</p>
            </div>
            <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
              See more <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recommendations.map((listing) => (
              <div key={listing._id} className="flex flex-col gap-1.5">
                <ListingCard
                  listing={listing}
                  saved={savedIds.has(listing._id)}
                  onToggleSave={handleToggleSave}
                />
                {listing.recommendationReasons?.[0] && (
                  <p className="px-1 text-[11px] font-medium text-brand-800">
                    {listing.recommendationScore ? `Match ${listing.recommendationScore}% · ` : ''}
                    {listing.recommendationReasons.slice(0, 2).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Listings */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Recently added properties</h2>
            <p className="mt-1 text-sm text-slate-600">
              Latest active listings across native and demonstration sources.
            </p>
          </div>
          <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
            Explore map <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : featured.map((listing) => (
                <ListingCard
                  key={listing._id}
                  listing={listing}
                  saved={savedIds.has(listing._id)}
                  onToggleSave={handleToggleSave}
                />
              ))}
        </div>
      </section>

      {/* Popular Cities */}
      {stats?.cities?.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-slate-900">Explore by city</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.cities.map((c) => (
              <Link
                key={c.city}
                to={`/browse?city=${encodeURIComponent(c.city)}`}
                className="surface-card flex items-center justify-between p-5 transition hover:border-brand-600 hover:shadow-card-hover"
              >
                <div>
                  <p className="flex items-center gap-1.5 font-display text-base font-bold text-slate-900">
                    <MapPin className="h-4 w-4 text-brand-700" />
                    {c.city}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.count} listings · avg {formatCurrency(c.avgRent)}/mo
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10">
          <h2 className="font-display text-2xl font-bold text-slate-900">How RentEase works</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {[
              {
                icon: Search,
                title: '1. Search with maps or plain English',
                desc: 'Filter by city, deposit, furnishing, amenities, radius, or describe what you want in natural language.',
              },
              {
                icon: CheckCircle2,
                title: '2. Compare costs and market medians',
                desc: 'Inspect total move-in cost, side-by-side comparison up to 4 homes, and comparable asking-rent benchmarks.',
              },
              {
                icon: MessageSquare,
                title: '3. Chat and schedule visits directly',
                desc: 'Message landlords in real time via Socket.IO and book conflict-free visit slots for native listings.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title}>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Landlord CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 px-8 py-10 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Have a property to rent out?</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              Publish directly to RentEase, manage tour slots, track real listing views and
              inquiries, and chat with prospective tenants in one workspace.
            </p>
          </div>
          <Link
            to={user?.role === 'landlord' ? '/create-listing' : '/signup'}
            className="shrink-0 rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-500"
          >
            {user?.role === 'landlord' ? 'Add a Listing' : 'Start Listing Free'}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
