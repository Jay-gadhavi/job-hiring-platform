const express = require('express');
const router = express.Router();
const Job = require('../models/Job');
const Worker = require('../models/Worker');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const protect = require('../middleware/auth');
const { getIO } = require('../config/socket');



router.post('/request', protect, async (req, res) => {
  try {
    const { workerId, skill, description, address } = req.body;

    if (!workerId || !skill) {
      return res.status(400).json({ message: 'Worker and skill are required' });
    }

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    if (!worker.available) {
      return res.status(400).json({ message: 'This worker is currently busy/offline' });
    }

    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only customers can request jobs' });
    }

    if (req.user.id === worker.user.toString()) {
      return res.status(400).json({ message: "You cannot request yourself" });
    }

    // Prevent duplicate pending requests to the same worker
    const existingPending = await Job.findOne({
      customer: req.user.id,
      worker: workerId,
      status: 'pending'
    });
    if (existingPending) {
      return res.status(400).json({
        message: 'You already have a pending request with this worker.'
      });
    }

    // Derive service amount server-side from worker profile to prevent price tampering
    const amount = worker.hourlyRate || 500;
    const cleanDescription = typeof description === 'string' && description.trim()
      ? description.trim()
      : 'Service requested';

    const cleanAddress = typeof address === 'string' ? address.trim() : '';

    const job = await Job.create({
      customer: req.user.id,
      worker: workerId,
      skill: skill.trim(),
      description: cleanDescription,
      address: cleanAddress,
      amount,
      currency: 'INR',
      paymentStatus: 'unpaid'
    });

    // Create Notification for the worker
    const notification = await Notification.create({
      user: worker.user,
      sender: req.user.id,
      message: `You have received a new job request for '${skill}'.`,
      type: 'job_request',
      relatedId: job._id
    });

    // Emit real-time socket events
    const io = getIO();
    if (io) {
      const populatedNotif = await Notification.findById(notification._id).populate('sender', 'name');
      io.to(`user_${worker.user}`).emit('notification', populatedNotif);
      io.to(`user_${worker.user}`).emit('job_updated', { type: 'new_job', job });
    }

    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/worker', protect, async (req, res) => {
  try {
    const worker = await Worker.findOne({ user: req.user.id });
    if (!worker) return res.status(404).json({ message: 'Worker profile not found' });

    const filter = { worker: worker._id };
    if (req.query.status && ['pending', 'accepted', 'rejected', 'completed', 'cancelled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const jobs = await Job.find(filter)
      .select('-completionOtp')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/customer', protect, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only customers can view their job requests' });
    }

    const jobs = await Job.find({ customer: req.user.id })
      .populate({
        path: 'worker',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('review')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.patch('/:id', protect, async (req, res) => {
  try {
    const { status } = req.body;

    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const worker = await Worker.findOne({ user: req.user.id });
    if (!worker || job.worker.toString() !== worker._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this job' });
    }

    const VALID_TRANSITIONS = {
      pending: ['accepted', 'rejected'],
      accepted: ['completed'],
      rejected: [],
      completed: []
    };

    const allowedNext = VALID_TRANSITIONS[job.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Cannot change job status from '${job.status}' to '${status}'`
      });
    }

    if (status === 'accepted') {
      job.completionOtp = String(Math.floor(1000 + Math.random() * 9000));
    }

    if (status === 'completed' && job.completionOtp) {
      const providedOtp = String(req.body.otp || '').trim();
      if (!providedOtp || providedOtp !== job.completionOtp) {
        return res.status(400).json({
          message: 'Invalid 4-digit completion code. Ask the customer for the code.'
        });
      }
    }

    job.status = status;
    await job.save();

    // Create Notification for the customer
    const notification = await Notification.create({
      user: job.customer,
      sender: req.user.id,
      message: `Your job request for '${job.skill}' has been ${status}.`,
      type: 'job_status',
      relatedId: job._id
    });

    const safeJob = job.toObject();
    delete safeJob.completionOtp;

    // Emit real-time socket events
    const io = getIO();
    if (io) {
      const populatedNotif = await Notification.findById(notification._id).populate('sender', 'name');
      io.to(`user_${job.customer}`).emit('notification', populatedNotif);
      io.to(`user_${job.customer}`).emit('job_updated', { type: 'status_changed', job: safeJob });
    }

    res.json(safeJob);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Customer cancels a pending job request
router.patch('/:id/cancel', protect, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('worker');
    if (!job) return res.status(404).json({ message: 'Job not found' });

    if (job.customer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the requesting customer can cancel this job' });
    }

    if (job.status !== 'pending') {
      return res.status(400).json({ message: `Cannot cancel a job that is already ${job.status}` });
    }

    job.status = 'cancelled';
    await job.save();

    if (job.worker?.user) {
      const notification = await Notification.create({
        user: job.worker.user,
        sender: req.user.id,
        message: `A customer cancelled their pending request for '${job.skill}'.`,
        type: 'job_status',
        relatedId: job._id
      });

      const io = getIO();
      if (io) {
        const populatedNotif = await Notification.findById(notification._id).populate('sender', 'name');
        io.to(`user_${job.worker.user}`).emit('notification', populatedNotif);
        io.to(`user_${job.worker.user}`).emit('job_updated', { type: 'job_cancelled', job });
      }
    }

    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;