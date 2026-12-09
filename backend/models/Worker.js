const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skills: [{ type: String }],
  city: { type: String, required: true },
  experience: { type: Number, default: 0 },
  phone: { type: String, required: true },
  available: { type: Boolean, default: true },
  bio: { type: String },
  hourlyRate: { type: Number, default: 350 },
  averageRating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  }
}, { timestamps: true });

workerSchema.index({ location: '2dsphere' });
workerSchema.index({ available: 1, city: 1, averageRating: -1 });
workerSchema.index({ user: 1 }, { unique: true });

module.exports = mongoose.model('Worker', workerSchema);
