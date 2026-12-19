import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  CalendarClock,
  Eye,
  Heart,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ListingCard from '../components/ListingCard';
import api from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatISTDateTime } from '../utils/listings';

export default function DashboardPage() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(
    searchParams.get('tab') || (user?.role === 'landlord' ? 'listings' : 'saved')
  );

  const [saved, setSaved] = useState([]);
  const [recent, setRecent] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [visits, setVisits] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [prefBudgetMax, setPrefBudgetMax] = useState(user?.preferences?.budgetMax || 20000);
  const [prefCity, setPrefCity] = useState(user?.preferences?.preferredCities?.[0] || '');
  const [prefSavedMsg, setPrefSavedMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const visitsRes = await api.get('/visits').catch(() => ({ data: [] }));
      setVisits(visitsRes.data || []);

      if (user?.role === 'landlord') {
        const { data } = await api.get('/user/listings');
        setMyListings(data || []);
      } else {
        const [savedRes, recentRes, searchRes, recRes] = await Promise.all([
          api.get('/user/saved').catch(() => ({ data: [] })),
          api.get('/user/recently-viewed').catch(() => ({ data: [] })),
          api.get('/user/saved-searches').catch(() => ({ data: [] })),
          api.get('/intelligence/recommendations', { params: { limit: 4 } }).catch(() => ({ data: { items: [] } })),
        ]);
        setSaved(savedRes.data || []);
        setRecent(recentRes.data || []);
        setSavedSearches(searchRes.data || []);
        setRecommendations(recRes.data?.items || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, user?.role]);

  const changeTab = (next) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleStatusToggle = async (listingId, nextStatus) => {
    try {
      await api.put(`/listings/${listingId}`, { status: nextStatus });
      setMyListings((prev) => prev.map((l) => (l._id === listingId ? { ...l, status: nextStatus } : l)));
    } catch {
      // ignore
    }
  };

  const handleDeleteListing = async (listingId) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await api.delete(`/listings/${listingId}`);
      setMyListings((prev) => prev.filter((l) => l._id !== listingId));
    } catch {
      // ignore
    }
  };

  const handleVisitAction = async (visitId, status) => {
    try {
      await api.patch(`/visits/${visitId}/status`, { status });
      setVisits((prev) => prev.map((v) => (v._id === visitId ? { ...v, status } : v)));
    } catch {
      // ignore
    }
  };

  const handleUnsave = async (listingId) => {
    await api.post(`/listings/${listingId}/save`);
    setSaved((prev) => prev.filter((l) => l._id !== listingId));
  };

  const handleDeleteSearch = async (searchId) => {
    await api.delete(`/user/saved-searches/${searchId}`);
    setSavedSearches((prev) => prev.filter((s) => s._id !== searchId));
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/user/preferences', {
        preferences: {
          budgetMax: Number(prefBudgetMax),
          preferredCities: prefCity ? [prefCity] : [],
        },
      });
      updateUser(data);
      setPrefSavedMsg('Preferences updated.');
      setTimeout(() => setPrefSavedMsg(''), 2500);
    } catch {
      setPrefSavedMsg('Could not update preferences.');
    }
  };

  const landlordTabs = [
    { id: 'listings', label: `My Listings (${myListings.length})` },
    { id: 'visits', label: `Visit Requests (${visits.length})` },
  ];
  const tenantTabs = [
    { id: 'saved', label: `Saved (${saved.length})`, icon: Heart },
    { id: 'recommended', label: 'For You', icon: Sparkles },
    { id: 'recent', label: `Recently Viewed (${recent.length})`, icon: Eye },
    { id: 'visits', label: `Visits (${visits.length})`, icon: CalendarClock },
    { id: 'searches', label: `Saved Searches (${savedSearches.length})`, icon: Bookmark },
    { id: 'preferences', label: 'Preferences', icon: Bell },
  ];

  const totalViews = myListings.reduce((s, l) => s + (l.views || 0), 0);
  const totalSaves = myListings.reduce((s, l) => s + (l.savesCount || 0), 0);
  const totalInquiries = myListings.reduce((s, l) => s + (l.inquiriesCount || 0), 0);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              {user?.role === 'landlord' ? 'Landlord Workspace' : 'Tenant Dashboard'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Welcome back, {user?.name}. Manage your activity using real database records.
            </p>
          </div>
          {user?.role === 'landlord' && (
            <Link to="/create-listing" className="btn-primary">
              <Plus className="h-4 w-4" />
              Add New Listing
            </Link>
          )}
        </div>

        {/* Landlord KPI Summary */}
        {user?.role === 'landlord' && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500">Total Properties</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                {myListings.length}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500">Total Views</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">{totalViews}</p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500">Saved by Tenants</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">{totalSaves}</p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs text-slate-500">Inquiries</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">{totalInquiries}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-7 flex gap-2 overflow-x-auto border-b border-slate-200 pb-px">
          {(user?.role === 'landlord' ? landlordTabs : tenantTabs).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => changeTab(t.id)}
              className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? 'border-brand-700 text-brand-800'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-64" />)}
            </div>
          ) : tab === 'listings' && user?.role === 'landlord' ? (
            myListings.length === 0 ? (
              <div className="surface-card p-12 text-center">
                <p className="font-display text-lg font-bold text-slate-900">No properties yet</p>
                <p className="mt-1 text-sm text-slate-600">Publish your first listing to start receiving inquiries.</p>
                <Link to="/create-listing" className="btn-primary mt-5">Create Listing</Link>
              </div>
            ) : (
              <div className="surface-card overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="p-4">Property</th>
                      <th className="p-4">Rent</th>
                      <th className="p-4">Views / Saves / Inquiries</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myListings.map((l) => (
                      <tr key={l._id}>
                        <td className="p-4">
                          <Link to={`/listings/${l._id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                            {l.title}
                          </Link>
                          <p className="text-xs text-slate-500">{l.locality}, {l.city}</p>
                        </td>
                        <td className="p-4 font-semibold text-slate-900">{formatCurrency(l.rent)}</td>
                        <td className="p-4 text-xs text-slate-600">
                          {l.views || 0} views · {l.savesCount || 0} saves · {l.inquiriesCount || 0} chats
                        </td>
                        <td className="p-4">
                          <select
                            value={l.status}
                            onChange={(e) => handleStatusToggle(l._id, e.target.value)}
                            className="input-field w-32 py-1 text-xs"
                          >
                            <option value="active">Active</option>
                            <option value="rented">Rented</option>
                            <option value="unavailable">Unavailable</option>
                          </select>
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link to={`/listings/${l._id}/edit`} className="btn-secondary py-1.5 text-xs">
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteListing(l._id)}
                              className="btn-ghost p-1.5 text-rose-600"
                              aria-label="Delete listing"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : tab === 'saved' ? (
            saved.length === 0 ? (
              <div className="surface-card p-12 text-center">
                <p className="font-display text-lg font-bold text-slate-900">No saved properties</p>
                <p className="mt-1 text-sm text-slate-600">Tap the heart icon on any listing to save it here.</p>
                <Link to="/browse" className="btn-primary mt-5">Explore listings</Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {saved.map((l) => (
                  <ListingCard key={l._id} listing={l} saved onToggleSave={handleUnsave} />
                ))}
              </div>
            )
          ) : tab === 'recommended' ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recommendations.map((l) => (
                <div key={l._id}>
                  <ListingCard listing={l} />
                  {l.recommendationReasons?.length > 0 && (
                    <p className="mt-1.5 text-[11px] font-medium text-brand-800">
                      {l.recommendationScore ? `Score ${l.recommendationScore}% · ` : ''}
                      {l.recommendationReasons.slice(0, 2).join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : tab === 'recent' ? (
            recent.length === 0 ? (
              <p className="surface-card p-10 text-center text-sm text-slate-500">
                Properties you view will appear here automatically.
              </p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {recent.map((l) => <ListingCard key={l._id} listing={l} />)}
              </div>
            )
          ) : tab === 'visits' ? (
            visits.length === 0 ? (
              <p className="surface-card p-10 text-center text-sm text-slate-500">
                No scheduled visits yet.
              </p>
            ) : (
              <div className="space-y-3">
                {visits.map((v) => (
                  <div
                    key={v._id}
                    className="surface-card flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div>
                      <Link
                        to={`/listings/${v.listingId?._id}`}
                        className="font-display text-base font-bold text-slate-900 hover:text-brand-700"
                      >
                        {v.listingId?.title || 'Property'}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {formatISTDateTime(v.scheduledAt)} IST ·{' '}
                        {user?.role === 'landlord'
                          ? `Tenant: ${v.tenantId?.name}`
                          : `Landlord: ${v.landlordId?.name}`}
                      </p>
                      {v.notes && <p className="mt-1 text-xs text-slate-500">Note: {v.notes}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                        {v.status}
                      </span>
                      {user?.role === 'landlord' && v.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleVisitAction(v._id, 'confirmed')}
                            className="btn-primary py-1.5 text-xs"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVisitAction(v._id, 'rejected')}
                            className="btn-secondary py-1.5 text-xs"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {user?.role === 'tenant' && ['pending', 'confirmed'].includes(v.status) && (
                        <button
                          type="button"
                          onClick={() => handleVisitAction(v._id, 'cancelled')}
                          className="btn-secondary py-1.5 text-xs text-rose-600"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'searches' ? (
            savedSearches.length === 0 ? (
              <p className="surface-card p-10 text-center text-sm text-slate-500">
                Save any filter combination on the Explore page to track new matching listings.
              </p>
            ) : (
              <div className="space-y-3">
                {savedSearches.map((s) => (
                  <div key={s._id} className="surface-card flex items-center justify-between p-4">
                    <div>
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-500">
                        Alerts {s.priceAlertEnabled ? 'enabled' : 'paused'} ·{' '}
                        {Object.entries(s.filters || {})
                          .filter(([, v]) => v && (!Array.isArray(v) || v.length))
                          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(',') : v}`)
                          .join(' · ') || 'All listings'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSearch(s._id)}
                      className="btn-ghost p-2 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (
            <form onSubmit={handleSavePrefs} className="surface-card max-w-md space-y-4 p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Discovery preferences
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Max Monthly Budget (₹)</label>
                <input
                  type="number"
                  value={prefBudgetMax}
                  onChange={(e) => setPrefBudgetMax(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Preferred City</label>
                <input
                  type="text"
                  value={prefCity}
                  onChange={(e) => setPrefCity(e.target.value)}
                  placeholder="e.g. Bengaluru"
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-primary">Save preferences</button>
              {prefSavedMsg && <p className="text-xs text-brand-700">{prefSavedMsg}</p>}
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
