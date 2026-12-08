/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Seed Script (src/seed/seedData.js)
 * ─────────────────────────────────────────────────────────────
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Resolve directory path in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import mongoose from 'mongoose';
import { User } from '../models/user.model.js';
import { Helper } from '../models/helper.model.js';
import { Request } from '../models/request.model.js';
import { Booking } from '../models/booking.model.js';
import { TrustScore } from '../models/trustScore.model.js';

const sampleWorkers = [
  // Delhi
  {
    name: 'Rajesh Sharma',
    email: 'rajesh.delhi@example.com',
    password: 'password123',
    phone: '9811223344',
    role: 'worker',
    city: 'Delhi',
    locality: 'Connaught Place',
    location: { type: 'Point', coordinates: [77.2167, 28.6328] },
    categories: ['electrician'],
    priceRange: { min: 300, max: 600, unit: 'per visit' },
    bio: 'Licensed Delhi electrician with 9+ years experience in domestic wiring and MCB tripping.',
    trustScore: 94,
    jobsCompleted: 62,
    jobsAccepted: 65,
    totalRatings: 60,
    ratingSum: 288.0,
  },
  {
    name: 'Preeti Singhania',
    email: 'preeti.delhi@example.com',
    password: 'password123',
    phone: '9811223346',
    role: 'worker',
    city: 'Delhi',
    locality: 'Dwarka',
    location: { type: 'Point', coordinates: [77.0689, 28.5921] },
    categories: ['house_cleaning'],
    priceRange: { min: 350, max: 900, unit: 'per visit' },
    bio: 'Professional deep house cleaning, modular kitchen scrub and bathroom sanitization specialist.',
    trustScore: 96,
    jobsCompleted: 74,
    jobsAccepted: 76,
    totalRatings: 72,
    ratingSum: 352.8,
  },
  // Mumbai
  {
    name: 'Sachin Patil',
    email: 'sachin.mumbai@example.com',
    password: 'password123',
    phone: '9822334455',
    role: 'worker',
    city: 'Mumbai',
    locality: 'Andheri West',
    location: { type: 'Point', coordinates: [72.8277, 19.1363] },
    categories: ['electrician'],
    priceRange: { min: 350, max: 700, unit: 'per visit' },
    bio: '10+ years electrical maintenance in Mumbai high-rises and apartments.',
    trustScore: 95,
    jobsCompleted: 88,
    jobsAccepted: 90,
    totalRatings: 85,
    ratingSum: 416.5,
  },
  {
    name: 'Mahesh Kadam',
    email: 'mahesh.mumbai@example.com',
    password: 'password123',
    phone: '9822334456',
    role: 'worker',
    city: 'Mumbai',
    locality: 'Bandra West',
    location: { type: 'Point', coordinates: [72.8295, 19.0596] },
    categories: ['plumber'],
    priceRange: { min: 300, max: 650, unit: 'per visit' },
    bio: 'Reliable plumbing expert for drain unblocking, faucet repair, and pipeline leakage.',
    trustScore: 89,
    jobsCompleted: 53,
    jobsAccepted: 56,
    totalRatings: 50,
    ratingSum: 235.0,
  },
  // Bengaluru
  {
    name: 'Suresh Gowda',
    email: 'suresh.blr@example.com',
    password: 'password123',
    phone: '9833445566',
    role: 'worker',
    city: 'Bengaluru',
    locality: 'Koramangala',
    location: { type: 'Point', coordinates: [77.6271, 12.9352] },
    categories: ['electrician'],
    priceRange: { min: 300, max: 650, unit: 'per visit' },
    bio: 'Bengaluru electrical specialist for smart home setup, UPS wiring, fan installations.',
    trustScore: 93,
    jobsCompleted: 70,
    jobsAccepted: 72,
    totalRatings: 67,
    ratingSum: 328.3,
  },
  // Lucknow
  {
    name: 'Ramesh Kumar',
    email: 'ramesh.electrician@example.com',
    password: 'password123',
    phone: '9876543210',
    role: 'worker',
    city: 'Lucknow',
    locality: 'Hazratganj',
    location: { type: 'Point', coordinates: [80.9462, 26.8467] },
    categories: ['electrician'],
    priceRange: { min: 250, max: 500, unit: 'per visit' },
    bio: 'Certified electrician with 8+ years of residential and commercial experience.',
    trustScore: 92,
    jobsCompleted: 45,
    jobsAccepted: 48,
    totalRatings: 42,
    ratingSum: 197.4,
  },
  {
    name: 'Sunil Sharma',
    email: 'sunil.plumber@example.com',
    password: 'password123',
    phone: '9876543211',
    role: 'worker',
    city: 'Lucknow',
    locality: 'Gomti Nagar',
    location: { type: 'Point', coordinates: [80.9984, 26.8522] },
    categories: ['plumber'],
    priceRange: { min: 200, max: 450, unit: 'per visit' },
    bio: 'Expert in leak repair, pipe fitting, sanitary installations, and bathroom fittings.',
    trustScore: 88,
    jobsCompleted: 38,
    jobsAccepted: 40,
    totalRatings: 35,
    ratingSum: 161.0,
  },
];

const sampleRequesters = [
  {
    name: 'Prince Sharma',
    email: 'prince@example.com',
    password: 'password123',
    phone: '9812345678',
    role: 'requester',
    city: 'Delhi',
    locality: 'Connaught Place',
    location: { type: 'Point', coordinates: [77.2167, 28.6328] },
  },
];

async function seed() {
  const uri = process.env.DB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sahayak';

  try {
    console.log(`Connecting to MongoDB at: ${uri.split('@')[1] ? 'MongoDB Atlas (Cluster)' : uri}`);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('✅ Connected to MongoDB.');

    // Clear existing data
    await User.deleteMany({});
    await Helper.deleteMany({});
    await Request.deleteMany({});
    await Booking.deleteMany({});
    await TrustScore.deleteMany({});
    console.log('🧹 Existing collections cleared.');

    // 1. Seed Requesters
    const createdRequesters = [];
    for (const r of sampleRequesters) {
      const user = await User.create(r);
      createdRequesters.push(user);
    }
    console.log(`👤 Created ${createdRequesters.length} requester account(s).`);

    // 2. Seed Workers
    for (const w of sampleWorkers) {
      const user = await User.create({
        name: w.name,
        email: w.email,
        password: w.password,
        phone: w.phone,
        role: w.role,
        city: w.city,
        locality: w.locality,
        location: w.location,
        isOnline: true,
      });

      const helper = await Helper.create({
        userId: user._id,
        categories: w.categories,
        priceRange: w.priceRange,
        bio: w.bio,
        trustScore: w.trustScore,
        jobsCompleted: w.jobsCompleted,
        jobsAccepted: w.jobsAccepted,
        totalRatings: w.totalRatings,
        ratingSum: w.ratingSum,
        isVerified: true,
      });

      await TrustScore.create({
        helperId: helper._id,
        score: w.trustScore,
        components: {
          responseTimeFactor: 0.75,
          completionRate: w.jobsAccepted > 0 ? parseFloat((w.jobsCompleted / w.jobsAccepted).toFixed(2)) : 1,
          normalizedRating: w.totalRatings > 0 ? parseFloat(((w.ratingSum / w.totalRatings) / 5).toFixed(2)) : 0,
        },
        rawInputs: {
          avgResponseTimeSeconds: 600,
          jobsCompleted: w.jobsCompleted,
          jobsAccepted: w.jobsAccepted,
          avgRating: w.totalRatings > 0 ? parseFloat((w.ratingSum / w.totalRatings).toFixed(1)) : 0,
          totalRatings: w.totalRatings,
        },
      });
    }

    console.log(`🛠️ Seeded ${sampleWorkers.length} verified workers across multiple cities.`);
    console.log('✨ Database seeding complete.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

seed();
