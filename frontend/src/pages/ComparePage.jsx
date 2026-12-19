import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, GitCompareArrows, Minus, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../utils/api';
import { useCompare } from '../context/CompareContext';
import { formatCurrency, getListingImage, getSourceLabel } from '../utils/listings';

export default function ComparePage() {
  const { compareIds, removeCompare, clearCompare } = useCompare();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (compareIds.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get('/listings/compare', { params: { ids: compareIds.join(',') } })
      .then(({ data }) => setItems(data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [compareIds]);

  const allAmenities = [...new Set(items.flatMap((i) => i.amenities || []))].sort();
  const minRent = items.length ? Math.min(...items.map((i) => i.rent)) : 0;

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              Compare properties
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Side-by-side breakdown of rent, total move-in cost, amenities, and market benchmarks
              (up to 4 listings).
            </p>
          </div>
          {items.length > 0 && (
            <button type="button" onClick={clearCompare} className="btn-secondary text-xs">
              <Trash2 className="h-4 w-4" />
              Clear all
            </button>
          )}
        </div>

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-80" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="surface-card mt-10 flex flex-col items-center justify-center p-14 text-center">
            <GitCompareArrows className="h-10 w-10 text-slate-300" />
            <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
              No properties selected yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-600">
              Click the compare icon on any listing card while browsing to evaluate up to 4 homes side by side.
            </p>
            <Link to="/browse" className="btn-primary mt-6">
              Explore listings
            </Link>
          </div>
        ) : (
          <div className="surface-card mt-8 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="w-48 bg-slate-50 p-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Attribute
                  </th>
                  {items.map((item) => (
                    <th key={item._id} className="p-4 align-top">
                      <div className="relative">
                        <img
                          src={getListingImage(item)}
                          alt={item.title}
                          className="h-32 w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeCompare(item._id)}
                          aria-label={`Remove ${item.title}`}
                          className="absolute right-2 top-2 rounded-full bg-white/95 p-1.5 text-slate-600 shadow hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <Link
                        to={`/listings/${item._id}`}
                        className="mt-2.5 block font-display text-sm font-bold text-slate-900 hover:text-brand-700"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs font-normal text-slate-500">
                        {item.locality}, {item.city}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Monthly Rent</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4">
                      <span
                        className={`font-display text-base font-extrabold ${
                          item.rent === minRent && items.length > 1 ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {formatCurrency(item.rent)}
                      </span>
                      {item.rent === minRent && items.length > 1 && (
                        <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                          Lowest
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Security Deposit</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 text-slate-800">
                      {formatCurrency(item.securityDeposit || 0)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Maintenance</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 text-slate-800">
                      {formatCurrency(item.maintenanceCharges || 0)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Est. Move-in Total</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 font-bold text-slate-900">
                      {formatCurrency((item.rent || 0) + (item.securityDeposit || 0) + (item.maintenanceCharges || 0))}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Type / Furnishing</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 capitalize text-slate-800">
                      {item.type} · {(item.furnishing || 'semi-furnished').replace('-', ' ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Area</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 text-slate-800">
                      {item.areaSqFt ? `${item.areaSqFt} sq.ft` : '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Price Intelligence</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 text-xs text-slate-700">
                      {item.priceIntelligence?.label || '—'}
                      {item.priceIntelligence?.diffPercent != null && (
                        <span className="block font-semibold text-brand-700">
                          {item.priceIntelligence.diffPercent > 0 ? '+' : ''}
                          {item.priceIntelligence.diffPercent}% vs median
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-slate-50 p-4 font-medium text-slate-600">Source</td>
                  {items.map((item) => (
                    <td key={item._id} className="p-4 text-xs font-medium text-slate-700">
                      {getSourceLabel(item)}
                    </td>
                  ))}
                </tr>
                {allAmenities.map((amenity) => (
                  <tr key={amenity}>
                    <td className="bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-600">
                      {amenity}
                    </td>
                    {items.map((item) => {
                      const has = (item.amenities || []).includes(amenity);
                      return (
                        <td key={item._id} className="px-4 py-2.5">
                          {has ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Minus className="h-4 w-4 text-slate-300" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
