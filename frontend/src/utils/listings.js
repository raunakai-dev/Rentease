export const CITIES = [
  'Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai', 'Kolkata', 'Ahmedabad',
  'Lucknow', 'Jaipur', 'Indore', 'Chandigarh', 'Kochi', 'Coimbatore', 'Bhopal', 'Nagpur',
  'Surat', 'Vijayawada', 'Amaravati', 'Visakhapatnam', 'Bhubaneswar', 'Thiruvananthapuram',
  'Vadodara', 'Mysuru', 'Dehradun', 'Patna', 'Guwahati', 'Nashik',
];

export const PROPERTY_TYPES = [
  'PG',
  'Private Room',
  'Shared Room',
  'Apartment',
  'Studio',
  '1BHK',
  '2BHK',
  '3BHK',
  'Flat',
];

export const ROOM_TYPES = PROPERTY_TYPES;

export const AMENITIES = [
  'WiFi',
  'AC',
  'Meals',
  'Parking',
  'Laundry',
  'Gym',
  'Power Backup',
  'Security',
  'Lift',
  'Balcony',
  'Water Purifier',
  'Geyser',
  'Study Desk',
  'Refrigerator',
  'Washing Machine',
  'Housekeeping',
];

export const FURNISHING_OPTIONS = [
  { value: 'furnished', label: 'Furnished' },
  { value: 'semi-furnished', label: 'Semi-furnished' },
  { value: 'unfurnished', label: 'Unfurnished' },
];

export const OCCUPANCY_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'double', label: 'Double' },
  { value: 'triple', label: 'Triple' },
  { value: 'family', label: 'Family' },
  { value: 'any', label: 'Any' },
];

export const GENDERS = ['Any', 'Male', 'Female'];

export const CITY_COORDINATES = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  'Delhi NCR': { lat: 28.6139, lng: 77.209 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Lucknow: { lat: 26.8467, lng: 80.9462 },
  Vijayawada: { lat: 16.5062, lng: 80.648 },
  Amaravati: { lat: 16.5131, lng: 80.5165 },
};

export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80';

export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export const formatCompactRent = (amount) => {
  const n = Number(amount || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `₹${n}`;
};

export const formatRelativeDate = (dateValue) => {
  if (!dateValue) return 'Recently updated';
  const diffMs = Date.now() - new Date(dateValue).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return mins <= 1 ? 'Just now' : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatISTDateTime = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getListingImage = (listing) => listing?.images?.[0] || FALLBACK_IMAGE;

export const getSourceLabel = (listing) => {
  if (listing?.sourceType === 'demo' || listing?.isDemo) return 'Demo Listing';
  if (listing?.sourceType === 'external') return listing?.sourceName || 'External Source';
  return 'Direct Landlord';
};

export const getListingCoords = (listing) => {
  const coords = listing?.location?.coordinates;
  if (Array.isArray(coords) && coords.length === 2 && Number.isFinite(coords[0]) && Number.isFinite(coords[1])) {
    return { lat: coords[1], lng: coords[0] };
  }
  return CITY_COORDINATES[listing?.city] || CITY_COORDINATES.Bengaluru;
};

export const buildListingQuery = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.filter(Boolean).forEach((item) => params.append(key, item));
      return;
    }
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  return params;
};

const resizeImageFile = (file) =>
  new Promise((resolve, reject) => {
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image exceeds 8MB limit'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const maxSize = 1200;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      image.onerror = reject;
      image.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const readImagesAsDataUrls = (fileList) =>
  Promise.all(Array.from(fileList).slice(0, 6).map((file) => resizeImageFile(file)));
