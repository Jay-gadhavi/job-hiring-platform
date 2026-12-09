const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const Job = require('../models/Job');
const Worker = require('../models/Worker');
const Notification = require('../models/Notification');
const protect = require('../middleware/auth');
const { getIO } = require('../config/socket');

// Create Payment Intent / Order
router.post('/create-intent', protect, async (req, res) => {
  try {
    const { jobId, gateway = 'sandbox' } = req.body;

    const job = await Job.findById(jobId).populate({
      path: 'worker',
      populate: { path: 'user', select: 'name email' }
    });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    if (job.customer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the requesting customer can pay for this job' });
    }

    if (job.status !== 'accepted' && job.status !== 'completed') {
      return res.status(400).json({ message: 'Payment can only be initiated for accepted or completed jobs' });
    }

    if (job.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'This job has already been paid for' });
    }

    const serviceAmount = Number(job.amount) || 500;
    const platformFee = Math.round(serviceAmount * 0.05); // 5% platform fee
    const totalAmount = serviceAmount + platformFee;
    const currency = job.currency || 'INR';

    // Check if Stripe API credentials are configured in environment
    if (gateway === 'stripe' && process.env.STRIPE_SECRET_KEY) {
      try {
        const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(totalAmount * 100), // convert to smallest currency unit (paise/cents)
          currency: currency.toLowerCase(),
          metadata: {
            jobId: job._id.toString(),
            customerId: req.user.id,
            workerId: job.worker._id.toString()
          }
        });

        return res.json({
          success: true,
          mode: 'stripe',
          clientSecret: paymentIntent.client_secret,
          intentId: paymentIntent.id,
          serviceAmount,
          platformFee,
          totalAmount,
          currency,
          job
        });
      } catch (stripeErr) {
        console.warn('Stripe gateway unavailable, falling back to sandbox simulator:', stripeErr.message);
      }
    }

    // Check if Razorpay API credentials are configured in environment
    if (gateway === 'razorpay' && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      try {
        const Razorpay = require('razorpay');
        const rzp = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET
        });

        const order = await rzp.orders.create({
          amount: Math.round(totalAmount * 100),
          currency,
          receipt: `rcpt_${job._id.toString().slice(-8)}`
        });

        return res.json({
          success: true,
          mode: 'razorpay',
          orderId: order.id,
          keyId: process.env.RAZORPAY_KEY_ID,
          serviceAmount,
          platformFee,
          totalAmount,
          currency,
          job
        });
      } catch (rzpErr) {
        console.warn('Razorpay gateway unavailable, falling back to sandbox simulator:', rzpErr.message);
      }
    }

    // Default Sandbox / Simulator
    const sandboxIntentId = `pi_sandbox_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    res.json({
      success: true,
      mode: 'sandbox',
      intentId: sandboxIntentId,
      serviceAmount,
      platformFee,
      totalAmount,
      currency,
      job
    });
  } catch (err) {
    console.error('Payment create intent error:', err);
    res.status(500).json({ message: err.message || 'Payment initiation failed' });
  }
});

// Confirm Payment
router.post('/confirm', protect, async (req, res) => {
  try {
    const {
      jobId,
      transactionId,
      orderId,
      signature,
      gateway = 'sandbox',
      cardLast4 = '4242'
    } = req.body;

    if (gateway === 'sandbox' && process.env.NODE_ENV === 'production') {
      return res.status(403).json({ message: 'Sandbox payments are disabled in production' });
    }

    const job = await Job.findById(jobId).populate('customer', 'name email');
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    if (job.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized payment confirmation' });
    }

    if (job.status !== 'accepted' && job.status !== 'completed') {
      return res.status(400).json({ message: 'Payment can only be confirmed for accepted or completed jobs' });
    }

    if (job.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Job is already marked as paid' });
    }

    // Gateway verification
    if (gateway === 'stripe' && process.env.STRIPE_SECRET_KEY) {
      if (!transactionId) {
        return res.status(400).json({ message: 'Stripe payment intent ID is required' });
      }
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      const intent = await stripe.paymentIntents.retrieve(transactionId);
      if (!intent || intent.status !== 'succeeded' || intent.metadata?.jobId !== job._id.toString()) {
        return res.status(400).json({ message: 'Stripe payment verification failed' });
      }
    } else if (gateway === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
      if (!orderId || !transactionId || !signature) {
        return res.status(400).json({ message: 'Razorpay payment verification parameters missing' });
      }
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${transactionId}`)
        .digest('hex');
      if (expectedSig !== signature) {
        return res.status(400).json({ message: 'Razorpay signature verification failed' });
      }
    } else if (!transactionId || typeof transactionId !== 'string') {
      return res.status(400).json({ message: 'Valid transactionId is required' });
    }

    const worker = await Worker.findById(job.worker).populate('user', 'name email');
    if (!worker) {
      return res.status(404).json({ message: 'Worker profile not found' });
    }

    const receiptNumber = `SKH-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const finalAmount = Number(job.amount) || 500;

    job.paymentStatus = 'paid';
    job.paymentDetails = {
      gateway,
      transactionId: transactionId || `txn_${Date.now()}`,
      paidAt: new Date(),
      receiptNumber,
      amountPaid: finalAmount,
      cardLast4
    };

    await job.save();

    // Create Notification for the worker
    const notification = await Notification.create({
      user: worker.user._id,
      sender: req.user.id,
      message: `Payment received: ₹${finalAmount} for '${job.skill}' from ${job.customer.name}.`,
      type: 'payment_received',
      relatedId: job._id
    });

    // Emit real-time socket events
    const io = getIO();
    if (io) {
      const populatedNotif = await Notification.findById(notification._id).populate('sender', 'name');
      io.to(`user_${worker.user._id}`).emit('notification', populatedNotif);
      io.to(`user_${worker.user._id}`).emit('job_updated', { type: 'payment_received', job });
      io.to(`user_${req.user.id}`).emit('job_updated', { type: 'payment_completed', job });
    }

    res.json({
      success: true,
      message: 'Payment processed successfully',
      job,
      receipt: {
        receiptNumber,
        amount: finalAmount,
        currency: job.currency,
        paidAt: job.paymentDetails.paidAt,
        transactionId: job.paymentDetails.transactionId,
        gateway: job.paymentDetails.gateway,
        cardLast4
      }
    });
  } catch (err) {
    console.error('Payment confirmation error:', err);
    res.status(500).json({ message: err.message || 'Payment confirmation failed' });
  }
});

// Get digital receipt
router.get('/receipt/:jobId', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId)
      .populate('customer', 'name email')
      .populate({
        path: 'worker',
        populate: { path: 'user', select: 'name email' }
      });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Verify user is either the customer, the worker, or an admin
    const isCustomer = job.customer._id.toString() === req.user.id;
    const isWorker = job.worker.user._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isWorker && !isAdmin) {
      return res.status(403).json({ message: 'Access denied to receipt' });
    }

    if (job.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'No receipt available for unpaid job' });
    }

    const serviceAmount = Number(job.amount) || 500;
    const platformFee = Math.round(serviceAmount * 0.05);
    const totalAmount = serviceAmount + platformFee;

    res.json({
      receiptNumber: job.paymentDetails?.receiptNumber || `SKH-${job._id.toString().slice(-6)}`,
      date: job.paymentDetails?.paidAt || job.updatedAt,
      transactionId: job.paymentDetails?.transactionId,
      gateway: job.paymentDetails?.gateway || 'sandbox',
      cardLast4: job.paymentDetails?.cardLast4 || '4242',
      customer: {
        name: job.customer.name,
        email: job.customer.email
      },
      worker: {
        name: job.worker.user.name,
        email: job.worker.user.email,
        phone: job.worker.phone,
        city: job.worker.city
      },
      job: {
        id: job._id,
        skill: job.skill,
        description: job.description,
        status: job.status
      },
      pricing: {
        serviceAmount,
        platformFee,
        totalAmount,
        currency: job.currency || 'INR'
      }
    });
  } catch (err) {
    console.error('Receipt fetch error:', err);
    res.status(500).json({ message: err.message || 'Failed to generate receipt' });
  }
});

// Worker Earnings Analytics
router.get('/worker-earnings', protect, async (req, res) => {
  try {
    const worker = await Worker.findOne({ user: req.user.id });
    if (!worker) {
      return res.status(404).json({ message: 'Worker profile not found' });
    }

    const jobs = await Job.find({ worker: worker._id })
      .populate('customer', 'name email')
      .sort({ updatedAt: -1 });

    const paidJobs = jobs.filter(j => j.paymentStatus === 'paid');
    const totalEarnings = paidJobs.reduce((sum, j) => sum + (Number(j.amount) || 0), 0);
    
    // Pending payments: accepted or completed jobs that are unpaid
    const pendingJobs = jobs.filter(j => (j.status === 'accepted' || j.status === 'completed') && j.paymentStatus !== 'paid');
    const pendingEarnings = pendingJobs.reduce((sum, j) => sum + (Number(j.amount) || 0), 0);

    res.json({
      totalEarnings,
      pendingEarnings,
      paidCount: paidJobs.length,
      pendingCount: pendingJobs.length,
      recentPayments: paidJobs.slice(0, 5).map(j => ({
        jobId: j._id,
        skill: j.skill,
        customerName: j.customer?.name || 'Customer',
        amount: j.amount,
        paidAt: j.paymentDetails?.paidAt,
        receiptNumber: j.paymentDetails?.receiptNumber
      }))
    });
  } catch (err) {
    console.error('Earnings fetch error:', err);
    res.status(500).json({ message: err.message || 'Failed to fetch earnings' });
  }
});

module.exports = router;
