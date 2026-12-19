import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Info } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../utils/api';
import { CITIES, formatCurrency } from '../utils/listings';

export default function AnalyticsPage() {
  const [includeDemo, setIncludeDemo] = useState(true);
  const [city, setCity] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/intelligence/analytics/market', {
        params: { includeDemo: String(includeDemo), ...(city ? { city } : {}) },
      })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [includeDemo, city]);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold text-slate-900">
              <BarChart3 className="h-7 w-7 text-brand-700" />
              Rental Market Insights
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Asking-rent distributions and medians computed directly from the RentEase database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter city analytics"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="input-field w-44 py-2"
            >
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => setIncludeDemo(e.target.checked)}
                className="h-4 w-4 rounded accent-brand-700"
              />
              Demo Analytics Mode
            </label>
          </div>
        </div>

        {/* Data provenance note */}
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Data transparency:</strong>{' '}
            {data?.note || 'Demo listings are separated from live market statistics.'}
          </p>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28" />)}
          </div>
        ) : !data || data.totalListings === 0 ? (
          <div className="surface-card mt-8 p-12 text-center">
            <p className="font-display text-lg font-bold text-slate-900">
              No listings available in this view
            </p>
            <p className="mt-1 text-sm text-slate-600">{data?.note}</p>
          </div>
        ) : (
          <>
            {/* KPI Row */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="surface-card p-5">
                <p className="text-xs font-medium text-slate-500">Sample Size</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {data.totalListings}
                </p>
              </div>
              <div className="surface-card p-5">
                <p className="text-xs font-medium text-slate-500">Median Asking Rent</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {formatCurrency(data.summary.medianRent)}
                </p>
              </div>
              <div className="surface-card p-5">
                <p className="text-xs font-medium text-slate-500">Average Security Deposit</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {formatCurrency(data.summary.avgDeposit)}
                </p>
              </div>
              <div className="surface-card p-5">
                <p className="text-xs font-medium text-slate-500">Avg. Rent / Sq.Ft.</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {data.summary.avgRentPerSqFt ? `₹${data.summary.avgRentPerSqFt}` : 'N/A'}
                </p>
              </div>
            </div>

            {/* Charts */}
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="surface-card p-6">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Median asking rent by city
                </h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byCity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="medianRent" name="Median Rent" fill="#0F766E" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="surface-card p-6">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Median rent by property type
                </h2>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byType}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="type" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="medianRent" name="Median Rent" fill="#0F172A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="surface-card p-6">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Asking rent distribution
                </h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.rentDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Listings" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="surface-card p-6">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Furnished vs. Semi vs. Unfurnished
                </h2>
                <div className="mt-4 space-y-3">
                  {data.byFurnishing.map((f) => (
                    <div
                      key={f.furnishing}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold capitalize text-slate-900">
                          {f.furnishing.replace('-', ' ')}
                        </p>
                        <p className="text-xs text-slate-500">{f.count} listings</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-base font-bold text-brand-800">
                          {formatCurrency(f.medianRent)}
                        </p>
                        <p className="text-[11px] text-slate-500">median / mo</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
