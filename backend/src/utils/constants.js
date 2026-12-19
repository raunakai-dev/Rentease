export const CITIES = [
  'Bengaluru',
  'Hyderabad',
  'Delhi NCR',
  'Mumbai',
  'Pune',
  'Lucknow',
  'Vijayawada',
  'Amaravati',
];

export const PROPERTY_TYPES = [
  'PG',
  'Private Room',
  'Shared Room',
  'Apartment',
  'Flat',
  'Studio',
  '1BHK',
  '2BHK',
  '3BHK',
];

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

export const FURNISHING_OPTIONS = ['furnished', 'semi-furnished', 'unfurnished'];
export const OCCUPANCY_OPTIONS = ['single', 'double', 'triple', 'family', 'any'];
export const GENDER_OPTIONS = ['Male', 'Female', 'Any'];

export const CITY_GEO = {
  Bengaluru: {
    lat: 12.9716,
    lng: 77.5946,
    localities: [
      { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
      { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
      { name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
      { name: 'Whitefield', lat: 12.9698, lng: 77.75 },
      { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
      { name: 'Electronic City', lat: 12.8456, lng: 77.6603 },
    ],
  },
  Hyderabad: {
    lat: 17.385,
    lng: 78.4867,
    localities: [
      { name: 'Madhapur', lat: 17.4483, lng: 78.3915 },
      { name: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
      { name: 'Kondapur', lat: 17.4699, lng: 78.3578 },
      { name: 'Banjara Hills', lat: 17.4156, lng: 78.4347 },
      { name: 'Hitech City', lat: 17.4435, lng: 78.3772 },
      { name: 'Ameerpet', lat: 17.4375, lng: 78.4483 },
    ],
  },
  'Delhi NCR': {
    lat: 28.6139,
    lng: 77.209,
    localities: [
      { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
      { name: 'Malviya Nagar', lat: 28.5355, lng: 77.2116 },
      { name: 'Noida Sector 62', lat: 28.6279, lng: 77.3649 },
      { name: 'Gurugram Cyber City', lat: 28.495, lng: 77.0895 },
      { name: 'Lajpat Nagar', lat: 28.5677, lng: 77.2433 },
      { name: 'Rohini', lat: 28.7495, lng: 77.0565 },
    ],
  },
  Mumbai: {
    lat: 19.076,
    lng: 72.8777,
    localities: [
      { name: 'Andheri West', lat: 19.1364, lng: 72.8296 },
      { name: 'Powai', lat: 19.1176, lng: 72.906 },
      { name: 'Bandra West', lat: 19.0596, lng: 72.8295 },
      { name: 'Malad West', lat: 19.1874, lng: 72.8484 },
      { name: 'Lower Parel', lat: 18.9977, lng: 72.8279 },
      { name: 'Thane West', lat: 19.2183, lng: 72.9781 },
    ],
  },
  Pune: {
    lat: 18.5204,
    lng: 73.8567,
    localities: [
      { name: 'Kothrud', lat: 18.5074, lng: 73.8077 },
      { name: 'Hinjewadi', lat: 18.5913, lng: 73.7389 },
      { name: 'Viman Nagar', lat: 18.5679, lng: 73.9143 },
      { name: 'Wakad', lat: 18.5975, lng: 73.7898 },
      { name: 'Baner', lat: 18.559, lng: 73.7868 },
      { name: 'Koregaon Park', lat: 18.5362, lng: 73.8939 },
    ],
  },
  Lucknow: {
    lat: 26.8467,
    lng: 80.9462,
    localities: [
      { name: 'Gomti Nagar', lat: 26.8496, lng: 80.9969 },
      { name: 'Hazratganj', lat: 26.8467, lng: 80.9462 },
      { name: 'Indira Nagar', lat: 26.8852, lng: 80.9866 },
      { name: 'Aliganj', lat: 26.8962, lng: 80.9395 },
      { name: 'Mahanagar', lat: 26.8758, lng: 80.9558 },
      { name: 'Jankipuram', lat: 26.9242, lng: 80.9412 },
    ],
  },
  Vijayawada: {
    lat: 16.5062,
    lng: 80.648,
    localities: [
      { name: 'Benz Circle', lat: 16.4971, lng: 80.6544 },
      { name: 'Auto Nagar', lat: 16.4944, lng: 80.6844 },
      { name: 'Governorpet', lat: 16.5123, lng: 80.6317 },
      { name: 'Gollapudi', lat: 16.5276, lng: 80.5831 },
      { name: 'Patamata', lat: 16.4942, lng: 80.6656 },
    ],
  },
  Amaravati: {
    lat: 16.5131,
    lng: 80.5165,
    localities: [
      { name: 'SRM University Area', lat: 16.4649, lng: 80.5082 },
      { name: 'Mangalagiri', lat: 16.4307, lng: 80.5681 },
      { name: 'Tadepalli', lat: 16.4675, lng: 80.6089 },
      { name: 'Neerukonda', lat: 16.4802, lng: 80.5023 },
      { name: 'VIT-AP Campus Road', lat: 16.4969, lng: 80.4992 },
    ],
  },
};

export const normalizeCityAlias = (city = '') => {
  const c = String(city).trim().toLowerCase();
  if (!c) return '';
  if (c === 'bangalore' || c === 'blr' || c === 'bengaluru') return 'Bengaluru';
  if (c === 'delhi' || c === 'new delhi' || c === 'noida' || c === 'gurugram' || c === 'gurgaon' || c === 'ncr' || c === 'delhi ncr') return 'Delhi NCR';
  if (c === 'hyd' || c === 'hyderabad') return 'Hyderabad';
  if (c === 'bombay' || c === 'mumbai') return 'Mumbai';
  if (c === 'pune') return 'Pune';
  if (c === 'lucknow' || c === 'lko') return 'Lucknow';
  if (c === 'vijayawada' || c === 'bza') return 'Vijayawada';
  if (c === 'amaravati' || c === 'amravati') return 'Amaravati';
  return String(city).trim();
};

export const getCityFallbackCoords = (city) => {
  const normalized = normalizeCityAlias(city);
  const info = CITY_GEO[normalized] || CITY_GEO.Bengaluru;
  return { lat: info.lat, lng: info.lng };
};

// Free-to-use Unsplash editorial interior photography (licensed for web display)
export const DEMO_PHOTO_SETS = [
  [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
  ],
  [
    'https://images.unsplash.com/photo-1502672023488-70e25813eb80?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80',
  ],
  [
    'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1000&q=80',
  ],
  [
    'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
  ],
  [
    'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80',
  ],
  [
    'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560448075-cbc16bb4af8e?auto=format&fit=crop&w=1000&q=80',
  ],
];
