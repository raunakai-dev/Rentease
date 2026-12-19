import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Heart,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import {
  FALLBACK_IMAGE,
  formatCurrency,
  formatRelativeDate,
  getSourceLabel,
} from '../utils/listings';
import { useCompare } from '../context/CompareContext';

export default function ListingCard({
  listing,
  saved = false,
  onToggleSave,
  onHover,
  highlighted = false,
  compact = false,
}) {
  const { isCompared, toggleCompare } = useCompare();
  const [imgIdx, setImgIdx] = useState(0);

  const images =
    Array.isArray(listing?.images) && listing.images.length > 0
      ? listing.images
      : [FALLBACK_IMAGE];

  const compared = isCompared(listing._id);
  const isDemo = listing?.sourceType === 'demo' || listing?.isDemo;
  const isVerified = listing?.verificationStatus === 'verified';

  const prevImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleCompareClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare(listing._id);
    if (res.limitReached) {
      window.alert('You can compare up to 4 properties at a time.');
    }
  };

  const handleSaveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleSave?.(listing._id);
  };

  return (
    <article
      onMouseEnter={() => onHover?.(listing._id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all duration-200 hover:shadow-card-hover ${
        highlighted ? 'border-brand-600 ring-2 ring-brand-600/20' : 'border-slate-200/90 shadow-card'
      }`}
    >
      {/* Image Carousel */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <Link to={`/listings/${listing._id}`} className="block h-full w-full">
          <img
            src={images[imgIdx] || FALLBACK_IMAGE}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
        </Link>

        {/* Source & verification chips */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
              isDemo
                ? 'bg-amber-50/95 text-amber-800 border border-amber-200/80'
                : listing.sourceType === 'external'
                  ? 'bg-sky-50/95 text-sky-800 border border-sky-200/80'
                  : 'bg-white/95 text-slate-800 border border-slate-200/80'
            }`}
          >
            {getSourceLabel(listing)}
          </span>
          {isVerified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50/95 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200/80">
              <ShieldCheck className="h-3 w-3" />
              Verified
            </span>
          )}
        </div>

        {/* Save & Compare buttons */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCompareClick}
            title={compared ? 'Remove from comparison' : 'Add to comparison'}
            aria-label={compared ? 'Remove from comparison' : 'Add to comparison'}
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition ${
              compared
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-white/60 bg-white/90 text-slate-700 hover:bg-white'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>

          {onToggleSave && (
            <button
              type="button"
              onClick={handleSaveClick}
              title={saved ? 'Remove from saved' : 'Save property'}
              aria-label={saved ? 'Remove from saved' : 'Save property'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition ${
                saved
                  ? 'border-rose-500 bg-rose-500 text-white'
                  : 'border-white/60 bg-white/90 text-slate-700 hover:bg-white hover:text-rose-600'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Carousel arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-0 shadow transition group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-0 shadow transition group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
              {images.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 w-1.5 rounded-full ${
                    idx === imgIdx ? 'bg-white' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <Link to={`/listings/${listing._id}`} className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-lg font-extrabold text-slate-900">
              {formatCurrency(listing.rent)}
              <span className="text-xs font-medium text-slate-500"> / mo</span>
            </p>
            <h3 className="mt-0.5 line-clamp-1 text-sm font-semibold text-slate-900">
              {listing.title}
            </h3>
          </div>
          <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
            {listing.type}
          </span>
        </div>

        <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">
            {listing.locality}, {listing.city}
          </span>
          {listing.distanceKm !== undefined && listing.distanceKm !== null && (
            <span className="ml-auto shrink-0 font-medium text-brand-700">
              {listing.distanceKm.toFixed(1)} km
            </span>
          )}
        </p>

        {!compact && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {listing.furnishing && (
              <span className="rounded bg-slate-50 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600 border border-slate-100">
                {listing.furnishing.replace('-', ' ')}
              </span>
            )}
            {(listing.amenities || []).slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="rounded bg-brand-50/60 px-2 py-0.5 text-[11px] font-medium text-brand-800"
              >
                {amenity}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>
            {listing.areaSqFt ? `${listing.areaSqFt} sq.ft` : listing.occupancy || 'Flexible stay'}
          </span>
          <span>Updated {formatRelativeDate(listing.updatedAt || listing.lastFetchedAt)}</span>
        </div>
      </Link>
    </article>
  );
}
