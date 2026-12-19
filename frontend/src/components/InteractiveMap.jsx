import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { formatCompactRent, formatCurrency, getListingCoords, getListingImage } from '../utils/listings';

function FitBoundsHelper({ listings, center }) {
  const map = useMap();

  useEffect(() => {
    if (listings.length === 0) {
      map.setView([center.lat, center.lng], 12);
      return;
    }
    const pts = listings.map((l) => {
      const c = getListingCoords(l);
      return [c.lat, c.lng];
    });
    const bounds = L.latLngBounds(pts);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [listings.length, center.lat, center.lng]);

  return null;
}

function MapBoundsWatcher({ onBoundsChange }) {
  useMapEvents({
    moveend(e) {
      if (!onBoundsChange) return;
      const b = e.target.getBounds();
      onBoundsChange({
        neLat: Number(b.getNorthEast().lat.toFixed(5)),
        neLng: Number(b.getNorthEast().lng.toFixed(5)),
        swLat: Number(b.getSouthWest().lat.toFixed(5)),
        swLng: Number(b.getSouthWest().lng.toFixed(5)),
      });
    },
  });
  return null;
}

export default function InteractiveMap({
  listings = [],
  highlightedId = null,
  onSelectListing,
  onSearchBounds,
  heightClass = 'h-[600px]',
  singleMarker = false,
}) {
  const center = useMemo(() => {
    if (listings.length > 0) return getListingCoords(listings[0]);
    return { lat: 12.9716, lng: 77.5946 };
  }, [listings]);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClass}`}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={singleMarker ? 14 : 11}
        scrollWheelZoom
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {!singleMarker && <FitBoundsHelper listings={listings} center={center} />}
        {onSearchBounds && <MapBoundsWatcher onBoundsChange={onSearchBounds} />}

        {listings.map((listing) => {
          const coords = getListingCoords(listing);
          const isHighlighted = highlightedId === listing._id;
          const icon = L.divIcon({
            className: 'rentease-price-marker',
            html: `<div class="rentease-marker-pill ${isHighlighted ? 'active' : ''}">${formatCompactRent(listing.rent)}</div>`,
            iconSize: [64, 28],
            iconAnchor: [32, 14],
          });

          return (
            <Marker
              key={listing._id}
              position={[coords.lat, coords.lng]}
              icon={icon}
              eventHandlers={{
                click: () => onSelectListing?.(listing._id),
              }}
            >
              <Popup minWidth={220}>
                <div className="w-56 font-sans">
                  <img
                    src={getListingImage(listing)}
                    alt={listing.title}
                    className="h-28 w-full rounded-md object-cover"
                  />
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    {formatCurrency(listing.rent)}/mo
                  </p>
                  <p className="truncate text-xs font-medium text-slate-800">{listing.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {listing.locality}, {listing.city}
                  </p>
                  <Link
                    to={`/listings/${listing._id}`}
                    className="mt-2 inline-block text-xs font-semibold text-teal-700 hover:underline"
                  >
                    View property →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
