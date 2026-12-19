export const CITIES = [
  // Tier 1 (8)
  'Bengaluru',
  'Mumbai',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  // Tier 2 (20)
  'Lucknow',
  'Jaipur',
  'Indore',
  'Chandigarh',
  'Kochi',
  'Coimbatore',
  'Bhopal',
  'Nagpur',
  'Surat',
  'Vijayawada',
  'Amaravati',
  'Visakhapatnam',
  'Bhubaneswar',
  'Thiruvananthapuram',
  'Vadodara',
  'Mysuru',
  'Dehradun',
  'Patna',
  'Guwahati',
  'Nashik',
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
  // === Tier 1 Cities ===
  Bengaluru: {
    tier: 1, rentMult: 1.32, lat: 12.9716, lng: 77.5946,
    localities: [
      { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
      { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
      { name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
      { name: 'Whitefield', lat: 12.9698, lng: 77.75 },
      { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
      { name: 'Electronic City', lat: 12.8456, lng: 77.6603 },
    ],
  },
  Mumbai: {
    tier: 1, rentMult: 1.65, lat: 19.076, lng: 72.8777,
    localities: [
      { name: 'Andheri West', lat: 19.1364, lng: 72.8296 },
      { name: 'Powai', lat: 19.1176, lng: 72.906 },
      { name: 'Bandra West', lat: 19.0596, lng: 72.8295 },
      { name: 'Malad West', lat: 19.1874, lng: 72.8484 },
      { name: 'Lower Parel', lat: 18.9977, lng: 72.8279 },
      { name: 'Thane West', lat: 19.2183, lng: 72.9781 },
    ],
  },
  'Delhi NCR': {
    tier: 1, rentMult: 1.25, lat: 28.6139, lng: 77.209,
    localities: [
      { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
      { name: 'Malviya Nagar', lat: 28.5355, lng: 77.2116 },
      { name: 'Noida Sector 62', lat: 28.6279, lng: 77.3649 },
      { name: 'Gurugram Cyber City', lat: 28.495, lng: 77.0895 },
      { name: 'Lajpat Nagar', lat: 28.5677, lng: 77.2433 },
      { name: 'Rohini', lat: 28.7495, lng: 77.0565 },
    ],
  },
  Hyderabad: {
    tier: 1, rentMult: 1.08, lat: 17.385, lng: 78.4867,
    localities: [
      { name: 'Madhapur', lat: 17.4483, lng: 78.3915 },
      { name: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
      { name: 'Kondapur', lat: 17.4699, lng: 78.3578 },
      { name: 'Banjara Hills', lat: 17.4156, lng: 78.4347 },
      { name: 'Hitech City', lat: 17.4435, lng: 78.3772 },
      { name: 'Ameerpet', lat: 17.4375, lng: 78.4483 },
    ],
  },
  Pune: {
    tier: 1, rentMult: 1.12, lat: 18.5204, lng: 73.8567,
    localities: [
      { name: 'Kothrud', lat: 18.5074, lng: 73.8077 },
      { name: 'Hinjewadi', lat: 18.5913, lng: 73.7389 },
      { name: 'Viman Nagar', lat: 18.5679, lng: 73.9143 },
      { name: 'Wakad', lat: 18.5975, lng: 73.7898 },
      { name: 'Baner', lat: 18.559, lng: 73.7868 },
      { name: 'Koregaon Park', lat: 18.5362, lng: 73.8939 },
    ],
  },
  Chennai: {
    tier: 1, rentMult: 1.02, lat: 13.0827, lng: 80.2707,
    localities: [
      { name: 'Adyar', lat: 13.0012, lng: 80.2565 },
      { name: 'Velachery', lat: 12.9815, lng: 80.218 },
      { name: 'OMR Thoraipakkam', lat: 12.9372, lng: 80.2337 },
      { name: 'Anna Nagar', lat: 13.085, lng: 80.2101 },
      { name: 'T Nagar', lat: 13.0418, lng: 80.2341 },
    ],
  },
  Kolkata: {
    tier: 1, rentMult: 0.88, lat: 22.5726, lng: 88.3639,
    localities: [
      { name: 'Salt Lake Sector V', lat: 22.5735, lng: 88.4331 },
      { name: 'New Town', lat: 22.5922, lng: 88.4846 },
      { name: 'Ballygunge', lat: 22.528, lng: 88.3659 },
      { name: 'Jadavpur', lat: 22.4988, lng: 88.3714 },
      { name: 'Park Street', lat: 22.5535, lng: 88.3526 },
    ],
  },
  Ahmedabad: {
    tier: 1, rentMult: 0.85, lat: 23.0225, lng: 72.5714,
    localities: [
      { name: 'Navrangpura', lat: 23.0365, lng: 72.5611 },
      { name: 'SG Highway', lat: 23.0396, lng: 72.5125 },
      { name: 'Satellite', lat: 23.03, lng: 72.5178 },
      { name: 'Prahlad Nagar', lat: 23.012, lng: 72.5074 },
      { name: 'Bopal', lat: 23.0338, lng: 72.4631 },
    ],
  },
  // === Tier 2 Cities ===
  Lucknow: {
    tier: 2, rentMult: 0.72, lat: 26.8467, lng: 80.9462,
    localities: [
      { name: 'Gomti Nagar', lat: 26.8496, lng: 80.9969 },
      { name: 'Hazratganj', lat: 26.8467, lng: 80.9462 },
      { name: 'Indira Nagar', lat: 26.8852, lng: 80.9866 },
      { name: 'Aliganj', lat: 26.8962, lng: 80.9395 },
      { name: 'Mahanagar', lat: 26.8758, lng: 80.9558 },
    ],
  },
  Jaipur: {
    tier: 2, rentMult: 0.76, lat: 26.9124, lng: 75.7873,
    localities: [
      { name: 'Malviya Nagar', lat: 26.8549, lng: 75.8243 },
      { name: 'Vaishali Nagar', lat: 26.9116, lng: 75.7433 },
      { name: 'Mansarovar', lat: 26.8686, lng: 75.7647 },
      { name: 'C-Scheme', lat: 26.9061, lng: 75.7997 },
    ],
  },
  Indore: {
    tier: 2, rentMult: 0.7, lat: 22.7196, lng: 75.8577,
    localities: [
      { name: 'Vijay Nagar', lat: 22.7533, lng: 75.8937 },
      { name: 'Palasia', lat: 22.7244, lng: 75.8839 },
      { name: 'Bhawarkua', lat: 22.6926, lng: 75.8676 },
      { name: 'Nipania', lat: 22.7623, lng: 75.9154 },
    ],
  },
  Chandigarh: {
    tier: 2, rentMult: 0.94, lat: 30.7333, lng: 76.7794,
    localities: [
      { name: 'Sector 17', lat: 30.7398, lng: 76.7827 },
      { name: 'Sector 35', lat: 30.7224, lng: 76.7628 },
      { name: 'Sector 22', lat: 30.7333, lng: 76.7711 },
      { name: 'Mohali Phase 7', lat: 30.7046, lng: 76.7179 },
    ],
  },
  Kochi: {
    tier: 2, rentMult: 0.86, lat: 9.9312, lng: 76.2673,
    localities: [
      { name: 'Kakkanad', lat: 10.0159, lng: 76.3419 },
      { name: 'Edappally', lat: 10.0261, lng: 76.3125 },
      { name: 'Kaloor', lat: 9.9951, lng: 76.2921 },
      { name: 'Panampilly Nagar', lat: 9.9633, lng: 76.2983 },
    ],
  },
  Coimbatore: {
    tier: 2, rentMult: 0.72, lat: 11.0168, lng: 76.9558,
    localities: [
      { name: 'RS Puram', lat: 11.0081, lng: 76.9502 },
      { name: 'Peelamedu', lat: 11.028, lng: 77.0028 },
      { name: 'Gandhipuram', lat: 11.0183, lng: 76.9725 },
      { name: 'Saravanampatti', lat: 11.0797, lng: 76.9997 },
    ],
  },
  Bhopal: {
    tier: 2, rentMult: 0.66, lat: 23.2599, lng: 77.4126,
    localities: [
      { name: 'MP Nagar', lat: 23.2313, lng: 77.4326 },
      { name: 'Arera Colony', lat: 23.2156, lng: 77.4304 },
      { name: 'Kolar Road', lat: 23.1765, lng: 77.4152 },
      { name: 'Shahpura', lat: 23.204, lng: 77.4241 },
    ],
  },
  Nagpur: {
    tier: 2, rentMult: 0.68, lat: 21.1458, lng: 79.0882,
    localities: [
      { name: 'Dharampeth', lat: 21.1419, lng: 79.0604 },
      { name: 'Sitabuldi', lat: 21.1458, lng: 79.084 },
      { name: 'Manish Nagar', lat: 21.0919, lng: 79.0642 },
      { name: 'Trimurti Nagar', lat: 21.119, lng: 79.0352 },
    ],
  },
  Surat: {
    tier: 2, rentMult: 0.78, lat: 21.1702, lng: 72.8311,
    localities: [
      { name: 'Vesu', lat: 21.1418, lng: 72.7709 },
      { name: 'Adajan', lat: 21.1959, lng: 72.7933 },
      { name: 'City Light', lat: 21.1691, lng: 72.7918 },
      { name: 'Piplod', lat: 21.1647, lng: 72.7764 },
    ],
  },
  Vijayawada: {
    tier: 2, rentMult: 0.68, lat: 16.5062, lng: 80.648,
    localities: [
      { name: 'Benz Circle', lat: 16.4971, lng: 80.6544 },
      { name: 'Auto Nagar', lat: 16.4944, lng: 80.6844 },
      { name: 'Governorpet', lat: 16.5123, lng: 80.6317 },
      { name: 'Patamata', lat: 16.4942, lng: 80.6656 },
    ],
  },
  Amaravati: {
    tier: 2, rentMult: 0.64, lat: 16.5131, lng: 80.5165,
    localities: [
      { name: 'SRM University Area', lat: 16.4649, lng: 80.5082 },
      { name: 'Mangalagiri', lat: 16.4307, lng: 80.5681 },
      { name: 'Tadepalli', lat: 16.4675, lng: 80.6089 },
      { name: 'VIT-AP Campus Road', lat: 16.4969, lng: 80.4992 },
    ],
  },
  Visakhapatnam: {
    tier: 2, rentMult: 0.72, lat: 17.6868, lng: 83.2185,
    localities: [
      { name: 'MVP Colony', lat: 17.7413, lng: 83.3372 },
      { name: 'Madhurawada', lat: 17.8189, lng: 83.3563 },
      { name: 'Rushikonda', lat: 17.7833, lng: 83.3853 },
      { name: 'Dwaraka Nagar', lat: 17.7279, lng: 83.306 },
    ],
  },
  Bhubaneswar: {
    tier: 2, rentMult: 0.68, lat: 20.2961, lng: 85.8245,
    localities: [
      { name: 'Patia', lat: 20.3533, lng: 85.8266 },
      { name: 'Saheed Nagar', lat: 20.2913, lng: 85.8458 },
      { name: 'Jaydev Vihar', lat: 20.2998, lng: 85.8211 },
      { name: 'Chandrasekharpur', lat: 20.3266, lng: 85.818 },
    ],
  },
  Thiruvananthapuram: {
    tier: 2, rentMult: 0.74, lat: 8.5241, lng: 76.9366,
    localities: [
      { name: 'Kazhakkoottam', lat: 8.5679, lng: 76.8731 },
      { name: 'Technopark Phase 1', lat: 8.5579, lng: 76.8801 },
      { name: 'Pattom', lat: 8.521, lng: 76.9426 },
      { name: 'Kowdiar', lat: 8.5249, lng: 76.9598 },
    ],
  },
  Vadodara: {
    tier: 2, rentMult: 0.68, lat: 22.3072, lng: 73.1812,
    localities: [
      { name: 'Alkapuri', lat: 22.3119, lng: 73.1723 },
      { name: 'Gotri', lat: 22.317, lng: 73.1419 },
      { name: 'Fatehgunj', lat: 22.3237, lng: 73.1859 },
      { name: 'Manjalpur', lat: 22.2756, lng: 73.1924 },
    ],
  },
  Mysuru: {
    tier: 2, rentMult: 0.68, lat: 12.2958, lng: 76.6394,
    localities: [
      { name: 'Vijayanagar', lat: 12.3338, lng: 76.618 },
      { name: 'Gokulam', lat: 12.3264, lng: 76.6256 },
      { name: 'Saraswathipuram', lat: 12.3052, lng: 76.6352 },
      { name: 'Hebbal', lat: 12.357, lng: 76.6109 },
    ],
  },
  Dehradun: {
    tier: 2, rentMult: 0.72, lat: 30.3165, lng: 78.0322,
    localities: [
      { name: 'Rajpur Road', lat: 30.3532, lng: 78.0686 },
      { name: 'Sahastradhara Road', lat: 30.3563, lng: 78.0867 },
      { name: 'Clement Town', lat: 30.2686, lng: 78.0078 },
      { name: 'Vasant Vihar', lat: 30.3263, lng: 78.0033 },
    ],
  },
  Patna: {
    tier: 2, rentMult: 0.62, lat: 25.5941, lng: 85.1376,
    localities: [
      { name: 'Boring Road', lat: 25.6164, lng: 85.1149 },
      { name: 'Kankarbagh', lat: 25.596, lng: 85.1604 },
      { name: 'Bailey Road', lat: 25.6127, lng: 85.0837 },
      { name: 'Patliputra Colony', lat: 25.6295, lng: 85.1074 },
    ],
  },
  Guwahati: {
    tier: 2, rentMult: 0.68, lat: 26.1445, lng: 91.7362,
    localities: [
      { name: 'GS Road', lat: 26.1445, lng: 91.773 },
      { name: 'Beltola', lat: 26.1268, lng: 91.8012 },
      { name: 'Six Mile', lat: 26.1355, lng: 91.8065 },
      { name: 'Zoo Road', lat: 26.1653, lng: 91.7798 },
    ],
  },
  Nashik: {
    tier: 2, rentMult: 0.65, lat: 19.9975, lng: 73.7898,
    localities: [
      { name: 'College Road', lat: 20.0063, lng: 73.7606 },
      { name: 'Gangapur Road', lat: 20.014, lng: 73.7524 },
      { name: 'Indira Nagar', lat: 19.9742, lng: 73.7898 },
      { name: 'Panchavati', lat: 20.0091, lng: 73.7975 },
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
  if (c === 'madras' || c === 'chennai') return 'Chennai';
  if (c === 'calcutta' || c === 'kolkata') return 'Kolkata';
  if (c === 'ahmedabad' || c === 'amd') return 'Ahmedabad';
  if (c === 'lucknow' || c === 'lko') return 'Lucknow';
  if (c === 'vizag' || c === 'visakhapatnam') return 'Visakhapatnam';
  if (c === 'trivandrum' || c === 'thiruvananthapuram') return 'Thiruvananthapuram';
  if (c === 'mysore' || c === 'mysuru') return 'Mysuru';
  if (c === 'baroda' || c === 'vadodara') return 'Vadodara';
  if (c === 'vijayawada' || c === 'bza') return 'Vijayawada';
  if (c === 'amaravati' || c === 'amravati') return 'Amaravati';
  const exact = CITIES.find((item) => item.toLowerCase() === c);
  return exact || String(city).trim();
};

export const getCityFallbackCoords = (city) => {
  const normalized = normalizeCityAlias(city);
  const info = CITY_GEO[normalized] || CITY_GEO.Bengaluru;
  return { lat: info.lat, lng: info.lng };
};

// Free-to-use licensed Unsplash interior photography grouped by property type (illustrative)
export const PHOTO_SETS_BY_TYPE = {
  PG: [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80',
  ],
  'Private Room': [
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
  ],
  'Shared Room': [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
  ],
  Studio: [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1000&q=80',
  ],
  '1BHK': [
    'https://images.unsplash.com/photo-1502672023488-70e25813eb80?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80',
  ],
  '2BHK': [
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1000&q=80',
  ],
  '3BHK': [
    'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80',
  ],
  Apartment: [
    'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560448075-cbc16bb4af8e?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
  ],
};

export const DEMO_PHOTO_SETS = Object.values(PHOTO_SETS_BY_TYPE);
