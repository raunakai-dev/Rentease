import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { CITIES } from '../utils/listings';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white">
                <Building2 className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-extrabold">
                Rent<span className="text-brand-700">Ease</span>
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              An intelligent rental marketplace combining geospatial search, transparent pricing
              analytics, real-time messaging, and visit scheduling for Indian cities.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Explore Cities
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {CITIES.slice(0, 6).map((city) => (
                <li key={city}>
                  <Link
                    to={`/browse?city=${encodeURIComponent(city)}`}
                    className="hover:text-brand-700"
                  >
                    Rentals in {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/browse" className="hover:text-brand-700">Browse Listings</Link>
              </li>
              <li>
                <Link to="/analytics" className="hover:text-brand-700">Market Insights</Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-brand-700">Compare Properties</Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-brand-700">List Your Property</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Data Transparency
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Synthetic properties are clearly labelled as <strong>Demo Listings</strong> and
              excluded from live market analytics by default. Map data © OpenStreetMap contributors.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} RentEase 2.0. Built on open-source technologies.</p>
          <p>All asking rents displayed in INR (₹).</p>
        </div>
      </div>
    </footer>
  );
}
