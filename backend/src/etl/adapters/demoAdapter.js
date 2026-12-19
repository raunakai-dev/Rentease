import { AMENITIES, CITY_GEO, PHOTO_SETS_BY_TYPE } from '../../utils/constants.js';

// Deterministic PRNG for reproducible, idempotent seed generation
const createRng = (seed = 20261220) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const TYPE_SPECS = [
  { type: 'PG', baseMin: 5500, baseMax: 11500, beds: 1, baths: 1, sqft: [140, 220], occ: ['single', 'double', 'triple'] },
  { type: 'Private Room', baseMin: 7500, baseMax: 15500, beds: 1, baths: 1, sqft: [180, 300], occ: ['single'] },
  { type: 'Shared Room', baseMin: 4000, baseMax: 8000, beds: 1, baths: 1, sqft: [180, 280], occ: ['double', 'triple'] },
  { type: 'Studio', baseMin: 10500, baseMax: 20500, beds: 1, baths: 1, sqft: [320, 480], occ: ['single', 'any'] },
  { type: '1BHK', baseMin: 11500, baseMax: 23000, beds: 1, baths: 1, sqft: [480, 720], occ: ['single', 'family', 'any'] },
  { type: '2BHK', baseMin: 18500, baseMax: 36000, beds: 2, baths: 2, sqft: [850, 1250], occ: ['family', 'any'] },
  { type: '3BHK', baseMin: 27000, baseMax: 55000, beds: 3, baths: 3, sqft: [1300, 1900], occ: ['family', 'any'] },
  { type: 'Apartment', baseMin: 19500, baseMax: 40000, beds: 2, baths: 2, sqft: [900, 1450], occ: ['family', 'any'] },
];

const ADJECTIVES = [
  'Sunlit', 'Quiet', 'Well-Maintained', 'Spacious', 'Modern', 'Corner',
  'Garden-Facing', 'Cozy', 'Breezy', 'Refurbished', 'Minimal', 'Bright',
];

const BUILDINGS = [
  'Residency', 'Heights', 'Enclave', 'Homes', 'Living',
  'Suites', 'Court', 'Terrace', 'Greens', 'Square',
];

export const generateDemoListings = (count = 720) => {
  const rng = createRng(7202026);
  const cities = Object.keys(CITY_GEO);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;

  const records = [];
  for (let i = 0; i < count; i += 1) {
    const city = cities[i % cities.length];
    const cityInfo = CITY_GEO[city];
    const loc = cityInfo.localities[Math.floor(rng() * cityInfo.localities.length)];
    const spec = TYPE_SPECS[Math.floor(rng() * TYPE_SPECS.length)];
    const mult = cityInfo.rentMult || 1;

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

    const amenityCount = randInt(4, 9);
    const shuffledAmenities = [...AMENITIES].sort(() => rng() - 0.5);
    const amenities = shuffledAmenities.slice(0, amenityCount);
    if (!amenities.includes('WiFi')) amenities.push('WiFi');
    if (spec.type === 'PG' && !amenities.includes('Meals') && rng() > 0.35) amenities.push('Meals');

    // Realistic scatter (~1.2 km around locality centroid)
    const lat = Number((loc.lat + (rng() - 0.5) * 0.02).toFixed(5));
    const lng = Number((loc.lng + (rng() - 0.5) * 0.02).toFixed(5));

    const areaSqFt = randInt(spec.sqft[0], spec.sqft[1]);
    const adj = pick(ADJECTIVES);
    const bldg = pick(BUILDINGS);
    const typePhotos = PHOTO_SETS_BY_TYPE[spec.type] || PHOTO_SETS_BY_TYPE.Apartment;
    const images = [...typePhotos];
    const availDaysAhead = randInt(-10, 45);
    const availableFrom = new Date(Date.now() + availDaysAhead * 24 * 60 * 60 * 1000).toISOString();

    records.push({
      externalId: `DEMO-IN-${String(i + 1).padStart(4, '0')}`,
      title: `${adj} ${spec.type} at ${loc.name} ${bldg}`,
      description: `Illustrative demonstration listing in ${loc.name}, ${city} (Tier ${cityInfo.tier}). This ${furnishing} ${spec.type} offers ${areaSqFt} sq.ft. with ${amenities.slice(0, 4).join(', ')}. Pricing, availability, and photos are representative demo data.`,
      rent,
      securityDeposit,
      maintenanceCharges,
      city,
      locality: loc.name,
      address: `${loc.name}, ${city}`,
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
      images,
      imageIsIllustrative: true,
      imageAttribution: 'Illustrative licensed photography via Unsplash',
      stayCategory: 'monthly',
      availableFrom,
      sourceType: 'demo',
      sourceName: 'RentEase Curated Demo Dataset (28 Cities)',
      sourceUrl: null,
      isDemo: true,
    });
  }

  return records;
};
