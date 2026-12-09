const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true },
  skill: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'completed'], default: 'pending' },
  amount: { type: Number, default: 500 },
  currency: { type: String, default: 'INR' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
  paymentDetails: {
    gateway: { type: String }, // 'stripe', 'razorpay', or 'sandbox'
    transactionId: { type: String },
    paidAt: { type: Date },
    receiptNumber: { type: String },
    amountPaid: { type: Number }
  },
  review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);