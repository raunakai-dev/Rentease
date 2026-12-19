import mongoose from 'mongoose';

const priceHistorySchema = new mongoose.Schema(
  {
    rent: { type: Number, required: true },
    recordedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 4000,
    },
    rent: {
      type: Number,
      required: true,
      min: 100,
      max: 1000000,
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: 0,
    },
    maintenanceCharges: {
      type: Number,
      default: 0,
      min: 0,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    locality: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [77.5946, 12.9716],
      },
    },
    type: {
      type: String,
      enum: [
        'PG',
        'Private Room',
        'Shared Room',
        'Apartment',
        'Flat',
        'Studio',
        '1BHK',
        '2BHK',
        '3BHK',
      ],
      required: true,
    },
    bedrooms: {
      type: Number,
      default: 1,
      min: 0,
      max: 10,
    },
    bathrooms: {
      type: Number,
      default: 1,
      min: 0,
      max: 10,
    },
    areaSqFt: {
      type: Number,
      default: null,
      min: 50,
    },
    furnishing: {
      type: String,
      enum: ['furnished', 'semi-furnished', 'unfurnished'],
      default: 'semi-furnished',
    },
    occupancy: {
      type: String,
      enum: ['single', 'double', 'triple', 'family', 'any'],
      default: 'any',
    },
    genderPreference: {
      type: String,
      enum: ['Male', 'Female', 'Any'],
      default: 'Any',
    },
    amenities: [{ type: String, trim: true }],
    images: [{ type: String }],
    imageIsIllustrative: {
      type: Boolean,
      default: false,
    },
    imageAttribution: {
      type: String,
      default: null,
      trim: true,
    },
    stayCategory: {
      type: String,
      enum: ['monthly', 'short_term'],
      default: 'monthly',
    },
    availableFrom: {
      type: Date,
      default: Date.now,
    },
    contactNumber: {
      type: String,
      trim: true,
    },
    views: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'rejected', 'rented', 'unavailable', 'stale'],
      default: 'active',
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified'],
      default: 'unverified',
    },
    sourceType: {
      type: String,
      enum: ['native', 'external', 'demo'],
      default: 'native',
    },
    sourceName: {
      type: String,
      default: 'RentEase Direct',
      trim: true,
    },
    sourceUrl: {
      type: String,
      default: null,
      trim: true,
    },
    externalId: {
      type: String,
      default: null,
      trim: true,
    },
    fingerprint: {
      type: String,
      default: null,
      trim: true,
    },
    lastFetchedAt: {
      type: Date,
      default: Date.now,
    },
    priceHistory: {
      type: [priceHistorySchema],
      default: [],
    },
    dataQualityStatus: {
      type: String,
      enum: ['complete', 'partial', 'needs_review'],
      default: 'complete',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Geospatial, text & filter indexes
listingSchema.index({ location: '2dsphere' });
listingSchema.index({ title: 'text', description: 'text', locality: 'text', city: 'text', address: 'text' });
listingSchema.index({ city: 1, rent: 1, type: 1 });
listingSchema.index({ status: 1, sourceType: 1, isDemo: 1 });
listingSchema.index({ fingerprint: 1 }, { unique: true, sparse: true });
listingSchema.index({ sourceName: 1, externalId: 1 }, { sparse: true });
listingSchema.index({ landlordId: 1, createdAt: -1 });

// Keep initial priceHistory populated & sync GeoJSON validity
listingSchema.pre('save', function (next) {
  if (this.isNew && (!this.priceHistory || this.priceHistory.length === 0)) {
    this.priceHistory = [{ rent: this.rent, recordedAt: new Date() }];
  } else if (this.isModified('rent') && !this.isNew) {
    this.priceHistory.push({ rent: this.rent, recordedAt: new Date() });
  }
  if (this.sourceType === 'demo') {
    this.isDemo = true;
  }
  next();
});

export default mongoose.model('Listing', listingSchema);
