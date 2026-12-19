import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['tenant', 'landlord', 'admin'],
      required: true,
      default: 'tenant',
    },
    phone: {
      type: String,
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    preferences: {
      budgetMin: { type: Number, default: 0 },
      budgetMax: { type: Number, default: 50000 },
      preferredCities: [{ type: String }],
      preferredLocalities: [{ type: String }],
      preferredTypes: [{ type: String }],
      preferredFurnishing: {
        type: String,
        enum: ['any', 'furnished', 'semi-furnished', 'unfurnished'],
        default: 'any',
      },
      preferredAmenities: [{ type: String }],
      emailNotifications: { type: Boolean, default: false },
      priceAlerts: { type: Boolean, default: true },
    },
    visitAvailability: {
      days: {
        type: [Number], // 0 = Sun ... 6 = Sat
        default: [1, 2, 3, 4, 5, 6],
      },
      slots: {
        type: [String], // e.g. '10:00', '12:00', '15:00', '17:00'
        default: ['10:00', '12:00', '15:00', '17:00'],
      },
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();

  try {
    const salt = await bcryptjs.genSalt(10);
    this.passwordHash = await bcryptjs.hash(this.passwordHash, salt);
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.methods.comparePassword = async function (password) {
  return bcryptjs.compare(password, this.passwordHash);
};

export default mongoose.model('User', userSchema);
