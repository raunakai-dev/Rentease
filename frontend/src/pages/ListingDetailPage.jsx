import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Flag,
  GitCompareArrows,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import InteractiveMap from '../components/InteractiveMap';
import ListingCard from '../components/ListingCard';
import api from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import { useCompare } from '../context/CompareContext';
import {
  FALLBACK_IMAGE,
  formatCurrency,
  formatRelativeDate,
  getListingCoords,
  getSourceLabel,
} from '../utils/listings';

export default function ListingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { isCompared, toggleCompare } = useCompare();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [saved, setSaved] = useState(false);
  const [pois, setPois] = useState({ items: [], available: false });

  // Message modal state
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgBody, setMsgBody] = useState('');
  const [msgStatus, setMsgStatus] = useState('');

  // Visit scheduling state
  const [visitDate, setVisitDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [visitSlot, setVisitSlot] = useState('10:00');
  const [visitNote, setVisitNote] = useState('');
  const [visitFeedback, setVisitFeedback] = useState('');

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('incorrect_price');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/listings/${id}`);
        setListing(data);
        setActiveImage(0);

        const coords = getListingCoords(data);
        api
          .get('/intelligence/pois', { params: { lat: coords.lat, lng: coords.lng } })
          .then((res) => setPois(res.data || { items: [], available: false }))
          .catch(() => {});
      } catch (err) {
        setError(err.userMessage || 'Listing not found.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (!user || !id) return;
    api
      .get('/user/saved')
      .then(({ data }) => {
        setSaved((data || []).some((l) => l._id === id));
      })
      .catch(() => {});
  }, [user?.id, id]);

  const handleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/listings/${id}/save`);
      setSaved(Boolean(data.saved));
    } catch {
      // ignore
    }
  };

  const handleStartConversation = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!msgBody.trim()) return;
    setMsgStatus('Sending...');
    try {
      const { data } = await api.post('/messages/conversations', {
        listingId: listing._id,
        body: msgBody.trim(),
      });
      setMsgOpen(false);
      setMsgBody('');
      navigate(`/messages?conversation=${data.conversation._id}`);
    } catch (err) {
      setMsgStatus(err.userMessage || 'Could not send message.');
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setVisitFeedback('Requesting...');
    try {
      await api.post('/visits', {
        listingId: listing._id,
        scheduledDate: visitDate,
        slotLabel: visitSlot,
        notes: visitNote,
      });
      setVisitFeedback('Visit requested! Track status in your dashboard.');
      setVisitNote('');
    } catch (err) {
      setVisitFeedback(err.userMessage || 'Could not schedule visit.');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/listings/${listing._id}/report`, {
        reason: reportReason,
        details: reportDetails,
      });
      setReportFeedback('Report submitted for moderation review.');
      setReportDetails('');
      setTimeout(() => setReportOpen(false), 1200);
    } catch (err) {
      setReportFeedback(err.userMessage || 'Could not submit report.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="skeleton h-8 w-48" />
          <div className="skeleton mt-6 h-96 w-full" />
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen bg-canvas">
        <Navbar />
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">Property unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link to="/browse" className="btn-primary mt-6">Back to Explore</Link>
        </div>
      </div>
    );
  }

  const images = listing.images?.length ? listing.images : [FALLBACK_IMAGE];
  const isNative = listing.sourceType === 'native' && Boolean(listing.landlordId);
  const isDemoListing = Boolean(listing.isDemo || listing.sourceType === 'demo');
  const canContactDirectly = isNative || isDemoListing;
  const moveInTotal = Number(listing.rent || 0) + Number(listing.securityDeposit || 0) + Number(listing.maintenanceCharges || 0);
  const pi = listing.priceIntelligence;

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link to="/browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" />
            Back to listings
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleCompare(listing._id)}
              className={`btn-secondary py-2 text-xs ${isCompared(listing._id) ? 'border-brand-700 bg-brand-50 text-brand-800' : ''}`}
            >
              <GitCompareArrows className="h-4 w-4" />
              {isCompared(listing._id) ? 'In Compare' : 'Compare'}
            </button>
            <button type="button" onClick={handleSave} className="btn-secondary py-2 text-xs">
              <Heart className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="btn-ghost py-2 text-xs text-slate-500 hover:text-rose-600"
            >
              <Flag className="h-4 w-4" />
              Report
            </button>
          </div>
        </div>

        {/* Title & Source banner */}
        <div className="mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                listing.isDemo
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : listing.sourceType === 'external'
                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                    : 'border-brand-200 bg-brand-50 text-brand-800'
              }`}
            >
              {getSourceLabel(listing)}
            </span>
            <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {listing.type}
            </span>
            {listing.verificationStatus === 'verified' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Property
              </span>
            )}
            <span className="text-xs text-slate-500">
              Updated {formatRelativeDate(listing.updatedAt || listing.lastFetchedAt)}
            </span>
          </div>

          <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            {listing.title}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin className="h-4 w-4 text-slate-400" />
            {listing.address || `${listing.locality}, ${listing.city}`}
          </p>
        </div>

        {/* Gallery */}
        <div className="grid gap-3 md:grid-cols-12">
          <div className="overflow-hidden rounded-xl bg-slate-100 md:col-span-8">
            <img
              src={images[activeImage] || FALLBACK_IMAGE}
              alt={listing.title}
              className="h-[340px] w-full object-cover sm:h-[420px]"
            />
            {(listing.imageIsIllustrative || listing.isDemo) && (
              <p className="bg-slate-900/75 px-3 py-1.5 text-[11px] text-slate-100">
                Illustrative representative photograph · {listing.imageAttribution || 'Licensed via Unsplash'}
              </p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3 md:col-span-4 md:grid-cols-1">
            {images.slice(0, 3).map((src, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`overflow-hidden rounded-xl border-2 transition ${
                  activeImage === idx ? 'border-brand-600' : 'border-transparent'
                }`}
              >
                <img
                  src={src}
                  alt={`${listing.title} view ${idx + 1}`}
                  className="h-24 w-full object-cover md:h-[132px]"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Main Detail + Sidebar */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Key facts */}
            <div className="surface-card grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Monthly Rent</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                  {formatCurrency(listing.rent)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Furnishing</p>
                <p className="mt-0.5 text-sm font-semibold capitalize text-slate-900">
                  {(listing.furnishing || 'semi-furnished').replace('-', ' ')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Area / Config</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {listing.areaSqFt ? `${listing.areaSqFt} sq.ft` : `${listing.bedrooms || 1} Bed · ${listing.bathrooms || 1} Bath`}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Occupancy / Gender</p>
                <p className="mt-0.5 text-sm font-semibold capitalize text-slate-900">
                  {listing.occupancy || 'Any'} · {listing.genderPreference || 'Any'}
                </p>
              </div>
            </div>

            {/* Description */}
            <section className="surface-card p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">About this property</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {listing.description || 'No additional description provided.'}
              </p>

              <h3 className="mt-6 text-sm font-semibold text-slate-900">Amenities</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {(listing.amenities || []).map((a) => (
                  <span
                    key={a}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </section>

            {/* Rental Price Intelligence */}
            {pi && (
              <section className="surface-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Rental price comparison
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {pi.scope} · Sample size: {pi.sampleSize} · {pi.dataSource}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      pi.status === 'below_median'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : pi.status === 'above_median'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {pi.status === 'below_median' && <TrendingDown className="h-3.5 w-3.5" />}
                    {pi.status === 'above_median' && <TrendingUp className="h-3.5 w-3.5" />}
                    {pi.label}
                  </span>
                </div>

                {pi.medianRent && (
                  <div className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-xs text-slate-500">This listing</p>
                      <p className="text-base font-bold text-slate-900">{formatCurrency(listing.rent)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Comparable median</p>
                      <p className="text-base font-bold text-slate-900">{formatCurrency(pi.medianRent)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Difference</p>
                      <p className={`text-base font-bold ${pi.diffPercent <= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {pi.diffPercent > 0 ? `+${pi.diffPercent}%` : `${pi.diffPercent}%`}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Map & Nearby POIs */}
            <section className="surface-card p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Location & neighborhood</h2>
              <div className="mt-4">
                <InteractiveMap listings={[listing]} singleMarker heightClass="h-[320px]" />
              </div>

              <div className="mt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Nearby points of interest
                  {pois.distanceType && (
                    <span className="ml-2 text-[11px] font-normal text-slate-500">
                      ({pois.distanceType})
                    </span>
                  )}
                </h3>
                {pois.available && pois.items.length > 0 ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {pois.items.slice(0, 8).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">{p.name}</p>
                          <p className="capitalize text-slate-500">{String(p.category).replace('_', ' ')}</p>
                        </div>
                        <span className="ml-2 shrink-0 font-semibold text-brand-700">
                          {p.straightLineKm.toFixed(1)} km
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    {pois.note || 'No cached OpenStreetMap POIs available for this coordinate yet.'}
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Right Sidebar: Cost breakdown, Contact & Visit booking */}
          <aside className="space-y-5 lg:col-span-4">
            {/* Move-in Cost Card */}
            <div className="surface-card sticky top-24 p-6">
              <p className="font-display text-2xl font-extrabold text-slate-900">
                {formatCurrency(listing.rent)}
                <span className="text-sm font-medium text-slate-500"> / month</span>
              </p>

              <div className="mt-4 space-y-2 border-y border-slate-100 py-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Monthly rent</span>
                  <span className="font-medium text-slate-900">{formatCurrency(listing.rent)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Security deposit</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(listing.securityDeposit || 0)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Maintenance charges</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(listing.maintenanceCharges || 0)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 font-semibold text-slate-900">
                  <span>Estimated move-in total</span>
                  <span>{formatCurrency(moveInTotal)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              {canContactDirectly ? (
                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => setMsgOpen(true)}
                    className="btn-primary w-full"
                  >
                    <MessageSquare className="h-4 w-4" />
                    {isDemoListing ? 'Message RentEase Admin' : 'Message Landlord'}
                  </button>

                  {listing.landlordId ? (
                    <p className="text-center text-xs text-slate-500">
                      Listed by <strong className="text-slate-700">{listing.landlordId.name}</strong>
                    </p>
                  ) : (
                    <p className="text-center text-[11px] text-slate-500">
                      Demo listing · Inquiries & visits route directly to <strong className="text-slate-700">RentEase Admin</strong>
                    </p>
                  )}

                  {/* Visit Scheduling Form */}
                  {user?.role !== 'landlord' && (
                    <form
                      onSubmit={handleScheduleVisit}
                      className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <CalendarClock className="h-4 w-4 text-brand-700" />
                        Schedule a visit
                      </h3>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={visitDate}
                          min={new Date().toISOString().slice(0, 10)}
                          onChange={(e) => setVisitDate(e.target.value)}
                          className="input-field py-1.5 text-xs"
                          required
                        />
                        <select
                          value={visitSlot}
                          onChange={(e) => setVisitSlot(e.target.value)}
                          className="input-field py-1.5 text-xs"
                        >
                          {['10:00', '12:00', '15:00', '17:00'].map((s) => (
                            <option key={s} value={s}>{s} IST</option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={visitNote}
                        onChange={(e) => setVisitNote(e.target.value)}
                        placeholder="Optional note for landlord"
                        className="input-field mt-2 py-1.5 text-xs"
                      />
                      <button type="submit" className="btn-secondary mt-3 w-full py-2 text-xs">
                        Request visit slot
                      </button>
                      {visitFeedback && (
                        <p className="mt-2 text-xs text-brand-800">{visitFeedback}</p>
                      )}
                    </form>
                  )}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-semibold">
                    {listing.isDemo
                      ? 'Demonstration Listing'
                      : `External Source: ${listing.sourceName}`}
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {listing.isDemo
                      ? 'This is a synthetic property for exploring search, maps, comparison, and analytics. Direct landlord messaging and visit booking are enabled on native listings.'
                      : 'Visit scheduling and direct messaging are managed on the original source website.'}
                  </p>
                  {listing.sourceUrl && (
                    <a
                      href={listing.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary mt-3 w-full py-2 text-xs"
                    >
                      View original listing <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {listing.similarListings?.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-xl font-bold text-slate-900">Similar properties nearby</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {listing.similarListings.map((sim) => (
                <ListingCard key={sim._id} listing={sim} compact />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Message Modal */}
      {msgOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-slate-900">Message landlord</h3>
            <p className="mt-1 text-xs text-slate-500">{listing.title}</p>
            <form onSubmit={handleStartConversation} className="mt-4">
              <textarea
                rows={4}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Hi, is this property still available? When can I visit?"
                className="input-field"
                required
              />
              {msgStatus && <p className="mt-2 text-xs text-brand-700">{msgStatus}</p>}
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setMsgOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">Send message</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-slate-900">Report listing</h3>
            <form onSubmit={handleSubmitReport} className="mt-4 space-y-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="input-field"
              >
                <option value="incorrect_price">Incorrect price or deposit</option>
                <option value="already_rented">Already rented / unavailable</option>
                <option value="fake_listing">Fake or misleading listing</option>
                <option value="duplicate">Duplicate property</option>
                <option value="scam">Suspected scam</option>
                <option value="other">Other</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share brief details for our moderation team"
                className="input-field"
              />
              {reportFeedback && <p className="text-xs text-brand-700">{reportFeedback}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReportOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">Submit report</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
