const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');
const protect = require('../middleware/auth');
const { getIO } = require('../config/socket');

router.post('/profile', protect, async (req, res) => {
  if (req.user.role !== 'worker') {
    return res.status(403).json({ message: 'Only workers can manage worker profiles' });
  }
  const { skills, city, experience, phone, bio, hourlyRate, latitude, longitude } = req.body;

  const cleanSkills = Array.isArray(skills) ? skills.map(s => String(s).trim()).filter(Boolean) : [];
  if (cleanSkills.length === 0) {
    return res.status(400).json({ message: 'At least one skill is required' });
  }
  if (!phone || String(phone).replace(/\D/g, '').length < 10) {
    return res.status(400).json({ message: 'Please provide a valid 10-digit phone number' });
  }
  const numExp = Number(experience) || 0;
  const numRate = hourlyRate !== undefined ? Number(hourlyRate) : 350;
  if (numExp < 0 || numRate < 50) {
    return res.status(400).json({ message: 'Experience must be >= 0 and hourly rate must be >= ₹50' });
  }

  try {
    const existing = await Worker.findOne({ user: req.user.id });
    if (existing) return res.status(400).json({ message: 'Profile already exists' });

    const workerData = {
      user: req.user.id,
      skills: cleanSkills,
      city: String(city || '').trim(),
      experience: numExp,
      phone: String(phone).trim(),
      bio,
      hourlyRate: numRate
    };

    if (latitude !== undefined && longitude !== undefined && latitude !== null && longitude !== null) {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        workerData.location = {
          type: 'Point',
          coordinates: [lng, lat]
        };
      }
    }

    const worker = await Worker.create(workerData);
    res.status(201).json(worker);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', async (req, res) => {
  const { skill, city, lat, lng, radius, page, limit } = req.query;
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
  const skipNum = (pageNum - 1) * limitNum;

  try {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    const radiusKm = parseFloat(radius) || 25;

    if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
      const matchQuery = { available: true };
      if (skill) matchQuery.skills = { $regex: skill, $options: 'i' };

      const geoWorkers = await Worker.aggregate([
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: [parsedLng, parsedLat]
            },
            distanceField: 'distance',
            maxDistance: radiusKm * 1000,
            spherical: true,
            query: matchQuery
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: '$user' },
        {
          $project: {
            'user.password': 0
          }
        },
        {
          $addFields: {
            distanceKm: {
              $round: [{ $divide: ['$distance', 1000] }, 1]
            }
          }
        },
        { $skip: skipNum },
        { $limit: limitNum }
      ]);

      // Also include workers in the searched city who haven't set GPS coordinates yet
      if (city && String(city).trim()) {
        const seenIds = new Set(geoWorkers.map(w => String(w._id)));
        const fallbackQuery = {
          available: true,
          city: { $regex: String(city).trim(), $options: 'i' },
          $or: [
            { 'location.coordinates': [0, 0] },
            { 'location.coordinates': { $exists: false } }
          ]
        };
        if (skill) fallbackQuery.skills = { $regex: skill, $options: 'i' };

        const cityOnlyWorkers = await Worker.find(fallbackQuery)
          .populate('user', 'name email')
          .sort({ averageRating: -1, numReviews: -1, createdAt: -1 })
          .limit(limitNum);

        for (const w of cityOnlyWorkers) {
          if (!seenIds.has(String(w._id))) {
            geoWorkers.push(w);
          }
        }
      }

      return res.json(geoWorkers);
    }

    let query = { available: true };
    if (skill) query.skills = { $regex: skill, $options: 'i' };
    if (city) query.city = { $regex: city, $options: 'i' };

    const workers = await Worker.find(query)
      .populate('user', 'name email')
      .sort({ averageRating: -1, numReviews: -1, createdAt: -1 })
      .skip(skipNum)
      .limit(limitNum);
    res.json(workers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/my-profile', protect, async (req, res) => {
  if (req.user.role !== 'worker') {
    return res.status(403).json({ message: 'Only workers can retrieve their worker profile' });
  }
  try {
    const worker = await Worker.findOne({ user: req.user.id }).populate('user', 'name email');
    if (!worker) return res.status(404).json({ message: 'Profile not found' });
    res.json(worker);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const worker = await Worker.findById(req.params.id).populate('user', 'name email');
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    res.json(worker);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/profile', protect, async (req, res) => {
  if (req.user.role !== 'worker') {
    return res.status(403).json({ message: 'Only workers can manage worker profiles' });
  }
  try {
    const worker = await Worker.findOne({ user: req.user.id });

    if (!worker) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    if (req.body.skills !== undefined) {
      const cleanSkills = Array.isArray(req.body.skills)
        ? req.body.skills.map(s => String(s).trim()).filter(Boolean)
        : [];
      if (cleanSkills.length === 0) {
        return res.status(400).json({ message: 'At least one skill is required' });
      }
      worker.skills = cleanSkills;
    }
    if (req.body.city !== undefined) worker.city = String(req.body.city).trim();
    if (req.body.experience !== undefined) {
      const numExp = Number(req.body.experience);
      if (isNaN(numExp) || numExp < 0) {
        return res.status(400).json({ message: 'Experience must be >= 0' });
      }
      worker.experience = numExp;
    }
    if (req.body.phone !== undefined) {
      if (String(req.body.phone).replace(/\D/g, '').length < 10) {
        return res.status(400).json({ message: 'Please provide a valid 10-digit phone number' });
      }
      worker.phone = String(req.body.phone).trim();
    }
    worker.bio = req.body.bio !== undefined ? req.body.bio : worker.bio;
    worker.available = req.body.available !== undefined ? req.body.available : worker.available;
    if (req.body.hourlyRate !== undefined) {
      const numRate = Number(req.body.hourlyRate);
      if (isNaN(numRate) || numRate < 50) {
        return res.status(400).json({ message: 'Hourly rate must be >= ₹50' });
      }
      worker.hourlyRate = numRate;
    }

    if (req.body.latitude !== undefined && req.body.longitude !== undefined && req.body.latitude !== null && req.body.longitude !== null) {
      const lat = parseFloat(req.body.latitude);
      const lng = parseFloat(req.body.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        worker.location = {
          type: 'Point',
          coordinates: [lng, lat]
        };
      }
    }

    await worker.save();

    const io = getIO();
    if (io) {
      io.emit('worker_availability_changed', {
        workerId: worker._id.toString(),
        available: worker.available,
      });
    }

    res.json({ message: 'Profile updated', worker });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
