import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import {
  AMENITIES,
  CITIES,
  FURNISHING_OPTIONS,
  GENDERS,
  OCCUPANCY_OPTIONS,
  PROPERTY_TYPES,
  readImagesAsDataUrls,
} from '../utils/listings';

export default function CreateListingPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    rent: '',
    securityDeposit: '',
    maintenanceCharges: 0,
    city: 'Bengaluru',
    locality: '',
    address: '',
    type: 'PG',
    bedrooms: 1,
    bathrooms: 1,
    areaSqFt: '',
    furnishing: 'semi-furnished',
    occupancy: 'any',
    genderPreference: 'Any',
    amenities: ['WiFi'],
    availableFrom: new Date().toISOString().slice(0, 10),
    contactNumber: '',
    images: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/listings/${id}`)
      .then(({ data }) => {
        setForm({
          title: data.title || '',
          description: data.description || '',
          rent: data.rent || '',
          securityDeposit: data.securityDeposit ?? '',
          maintenanceCharges: data.maintenanceCharges ?? 0,
          city: data.city || 'Bengaluru',
          locality: data.locality || '',
          address: data.address || '',
          type: data.type || 'PG',
          bedrooms: data.bedrooms ?? 1,
          bathrooms: data.bathrooms ?? 1,
          areaSqFt: data.areaSqFt ?? '',
          furnishing: data.furnishing || 'semi-furnished',
          occupancy: data.occupancy || 'any',
          genderPreference: data.genderPreference || 'Any',
          amenities: data.amenities || [],
          availableFrom: data.availableFrom ? new Date(data.availableFrom).toISOString().slice(0, 10) : '',
          contactNumber: data.contactNumber || '',
          images: data.images || [],
        });
      })
      .catch(() => setError('Could not load listing for editing.'));
  }, [id, isEdit]);

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleImageSelect = async (e) => {
    try {
      const urls = await readImagesAsDataUrls(e.target.files);
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls].slice(0, 6) }));
    } catch (err) {
      setError(err.message || 'Could not read image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (isEdit) {
        await api.put(`/listings/${id}`, form);
        navigate(`/listings/${id}`);
      } else {
        const { data } = await api.post('/listings', form);
        navigate(`/listings/${data._id}`);
      }
    } catch (err) {
      setError(err.userMessage || 'Could not save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <h1 className="mt-4 font-display text-3xl font-extrabold text-slate-900">
          {isEdit ? 'Edit property listing' : 'List a new property'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Provide accurate pricing, move-in cost, and locality details for prospective tenants.
        </p>

        <form onSubmit={handleSubmit} className="surface-card mt-6 space-y-5 p-6 sm:p-8">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Property Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Sunlit 2BHK near Indiranagar Metro"
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Monthly Rent (₹)</label>
              <input
                type="number"
                required
                min={500}
                value={form.rent}
                onChange={(e) => setForm({ ...form, rent: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Security Deposit (₹)</label>
              <input
                type="number"
                min={0}
                value={form.securityDeposit}
                onChange={(e) => setForm({ ...form, securityDeposit: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Maintenance (₹/mo)</label>
              <input
                type="number"
                min={0}
                value={form.maintenanceCharges}
                onChange={(e) => setForm({ ...form, maintenanceCharges: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-field"
              >
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Locality</label>
              <input
                type="text"
                required
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="e.g. Koramangala"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Property Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="input-field"
              >
                {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Furnishing</label>
              <select
                value={form.furnishing}
                onChange={(e) => setForm({ ...form, furnishing: e.target.value })}
                className="input-field"
              >
                {FURNISHING_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Occupancy</label>
              <select
                value={form.occupancy}
                onChange={(e) => setForm({ ...form, occupancy: e.target.value })}
                className="input-field"
              >
                {OCCUPANCY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Gender Preference</label>
              <select
                value={form.genderPreference}
                onChange={(e) => setForm({ ...form, genderPreference: e.target.value })}
                className="input-field"
              >
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Area (sq.ft)</label>
              <input
                type="number"
                value={form.areaSqFt}
                onChange={(e) => setForm({ ...form, areaSqFt: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Available From</label>
              <input
                type="date"
                value={form.availableFrom}
                onChange={(e) => setForm({ ...form, availableFrom: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Contact Phone</label>
              <input
                type="tel"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                placeholder="+91 ..."
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the space, house rules, nearby landmarks, and transit access..."
              className="input-field"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">Amenities</p>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const active = form.amenities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">Property Photos (up to 6)</p>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600 transition hover:border-brand-600">
              <Upload className="h-4 w-4 text-brand-700" />
              Select images (JPG/PNG/WebP)
              <input type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
            </label>
            {form.images.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {form.images.map((src, idx) => (
                  <img key={idx} src={src} alt="Preview" className="h-16 w-full rounded-lg object-cover" />
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link to="/dashboard" className="btn-secondary">Cancel</Link>
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Publish listing'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
