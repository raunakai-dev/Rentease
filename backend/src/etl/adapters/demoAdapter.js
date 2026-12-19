import { AMENITIES, CITY_GEO, DEMO_PHOTO_SETS } from '../../utils/constants.js';

// Deterministic pseudo-random generator for reproducible idempotent demo seed
const createRng = (seed = 20261219) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const CITY_RENT_MULTIPLIER = {
  Mumbai: 1.55,
  Bengaluru: 1.3,
  'Delhi NCR': 1.2,
  Hyderabad: 1.05,
  Pune: 1.1,
  Lucknow: 0.72,
  Vijayawada: 0.68,
  Amaravati: 0.65,
};

const TYPE_SPECS = [
  { type: 'PG', baseMin: 6000, baseMax: 12000, beds: 1, baths: 1, sqft: [140, 220], occ: ['single', 'double', 'triple'] },
  { type: 'Private Room', baseMin: 8000, baseMax: 16000, beds: 1, baths: 1, sqft: [180, 300], occ: ['single'] },
  { type: 'Shared Room', baseMin: 4500, baseMax: 8500, beds: 1, baths: 1, sqft: [180, 280], occ: ['double', 'triple'] },
  { type: 'Studio', baseMin: 11000, baseMax: 21000, beds: 1, baths: 1, sqft: [320, 480], occ: ['single', 'any'] },
  { type: '1BHK', baseMin: 12000, baseMax: 24000, beds: 1, baths: 1, sqft: [480, 720], occ: ['single', 'family', 'any'] },
  { type: '2BHK', baseMin: 19000, baseMax: 38000, beds: 2, baths: 2, sqft: [850, 1250], occ: ['family', 'any'] },
  { type: '3BHK', baseMin: 28000, baseMax: 58000, beds: 3, baths: 3, sqft: [1300, 1900], occ: ['family', 'any'] },
  { type: 'Apartment', baseMin: 20000, baseMax: 42000, beds: 2, baths: 2, sqft: [900, 1450], occ: ['family', 'any'] },
];

const ADJECTIVES = [
  'Sunlit',
  'Quiet',
  'Well-Maintained',
  'Spacious',
  'Modern',
  'Corner',
  'Garden-Facing',
  'Cozy',
  'Breezy',
  'Refurbished',
  'Minimal',
  'Bright',
];

const BUILDINGS = [
  'Residency',
  'Heights',
  'Enclave',
  'Homes',
  'Living',
  'Suites',
  'Court',
  'Terrace',
  'Greens',
  'Square',
];

export const generateDemoListings = (count = 200) => {
  const rng = createRng(42026);
  const cities = Object.keys(CITY_GEO);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;

  const records = [];
  for (let i = 0; i < count; i += 1) {
    const city = cities[i % cities.length];
    const cityInfo = CITY_GEO[city];
    const loc = cityInfo.localities[Math.floor(rng() * cityInfo.localities.length)];
    const spec = TYPE_SPECS[Math.floor(rng() * TYPE_SPECS.length)];
    const mult = CITY_RENT_MULTIPLIER[city] || 1;

    const rawRent = randInt(spec.baseMin, spec.baseMax) * mult;
    const rent = Math.round(rawRent / 500) * 500;
    const securityDeposit = spec.type === 'PG' || spec.type === 'Shared Room'
      ? rent
      : rent * pick([2, 2, 3]);
    const maintenanceCharges = spec.type === 'PG' || spec.type === 'Shared Room'
      ? 0
      : pick([0, 1000, 1500, 2000, 2500]);

    const furnishing = spec.type === 'PG' || spec.type === 'Shared Room'
      ? pick(['furnished', 'furnished', 'semi-furnished'])
      : pick(['furnished', 'semi-furnished', 'unfurnished']);

    const occupancy = pick(spec.occ);
    const genderPreference =
      spec.type === 'PG' || spec.type === 'Shared Room' || spec.type === 'Private Room'
        ? pick(['Male', 'Female', 'Any'])
        : 'Any';

    // Realistic amenity selection
    const amenityCount = randInt(4, 9);
    const shuffledAmenities = [...AMENITIES].sort(() => rng() - 0.5);
    const amenities = shuffledAmenities.slice(0, amenityCount);
    if (!amenities.includes('WiFi')) amenities.push('WiFi');
    if (spec.type === 'PG' && !amenities.includes('Meals') && rng() > 0.35) amenities.push('Meals');

    // Slight realistic coordinate scatter (~1.2 km around locality centroid)
    const latOffset = (rng() - 0.5) * 0.02;
    const lngOffset = (rng() - 0.5) * 0.02;
    const lat = Number((loc.lat + latOffset).toFixed(5));
    const lng = Number((loc.lng + lngOffset).toFixed(5));

    const areaSqFt = randInt(spec.sqft[0], spec.sqft[1]);
    const adj = pick(ADJECTIVES);
    const bldg = pick(BUILDINGS);
    const photos = DEMO_PHOTO_SETS[i % DEMO_PHOTO_SETS.length];
    const availDaysAhead = randInt(-10, 45);
    const availableFrom = new Date(Date.now() + availDaysAhead * 24 * 60 * 60 * 1000).toISOString();

    records.push({
      externalId: `DEMO-IN-${String(i + 1).padStart(4, '0')}`,
      title: `${adj} ${spec.type} at ${loc.name} ${bldg}`,
      description: `Demonstration listing in ${loc.name}, ${city}. This ${furnishing} ${spec.type} offers ${areaSqFt} sq.ft. of practical living space with ${amenities.slice(0, 4).join(', ')}. Conveniently positioned near transit, daily essentials, and major work/education hubs in ${city}. All pricing and availability shown here are synthetic demonstration data.`,
      rent,
      securityDeposit,
      maintenanceCharges,
      city,
      locality: loc.name,
      address: `Road No. ${randInt(1, 18)}, ${loc.name}, ${city}`,
      lat,
      lng,
      type: spec.type,
      bedrooms: spec.beds,
      bathrooms: spec.baths,
      areaSqFt,
      furnishing,
      occupancy,
      genderPreference,
      amenities,
      images: photos,
      availableFrom,
      sourceType: 'demo',
      sourceName: 'RentEase Demo Dataset',
      sourceUrl: null,
      isDemo: true,
    });
  }

  return records;
};
