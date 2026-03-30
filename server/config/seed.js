// server/config/seed.js — GigShield Database Seed Script
// Creates zones, admin user, sample workers, and active policies.
// Run with: node config/seed.js

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');
const Zone     = require('../models/Zone');
const User     = require('../models/User');
const Policy   = require('../models/Policy');

const ZONES_DATA = [
  {
    zoneId: 'DEL-NORTH', name: 'Delhi North', city: 'Delhi', state: 'Delhi',
    riskScore: 75, floodHistory: 3, avgAQI: 320,
    triggerThresholds: { rainMmPerHr: 20, heatCelsius: 43, aqiSevere: 400 },
    isActive: true,
  },
  {
    zoneId: 'DEL-SOUTH', name: 'Delhi South', city: 'Delhi', state: 'Delhi',
    riskScore: 65, floodHistory: 1, avgAQI: 280,
    triggerThresholds: { rainMmPerHr: 20, heatCelsius: 43, aqiSevere: 400 },
    isActive: true,
  },
  {
    zoneId: 'MUM-WEST', name: 'Mumbai West', city: 'Mumbai', state: 'Maharashtra',
    riskScore: 80, floodHistory: 5, avgAQI: 180,
    triggerThresholds: { rainMmPerHr: 18, heatCelsius: 40, aqiSevere: 350 },
    isActive: true,
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[seed] Connected to MongoDB Atlas');

    // Clear existing data
    console.log('[seed] Clearing existing data...');
    await Zone.deleteMany({});
    await User.deleteMany({});
    await Policy.deleteMany({});

    // Create zones
    console.log('[seed] Creating zones...');
    const zones = await Zone.insertMany(ZONES_DATA);
    zones.forEach((z) => console.log(`  Zone: ${z.name} (${z.zoneId}) riskScore=${z.riskScore}`));

    const [delNorth, delSouth, mumWest] = zones;

    // Create admin user
    console.log('[seed] Creating admin user...');
    const admin = await User.create({
      workerId: 'WRK-ADMIN',
      phone:    '9999999999',
      name:     'GigShield Admin',
      city:     'Delhi',
      platform: 'zomato',
      zoneId:   delNorth._id,
      isActive: true,
      riskScore: 0,
      tenure:   52,
    });
    console.log(`  Admin: ${admin.name} phone=${admin.phone} id=${admin._id}`);

    // Create 5 workers using individual creates (so pre-save workerId hook fires cleanly)
    console.log('[seed] Creating workers...');
    const workersData = [
      { workerId: 'WRK-001', name: 'Ravi Kumar',   phone: '9111111111', city: 'Delhi',  platform: 'zomato',  zoneId: delNorth._id, avgWeeklyIncome: 3500, riskScore: 42, tenure: 18, upiId: 'ravi@upi',   deviceFingerprint: 'DEV-ALPHA-001' },
      { workerId: 'WRK-002', name: 'Priya Sharma',  phone: '9222222222', city: 'Delhi',  platform: 'swiggy',  zoneId: delSouth._id, avgWeeklyIncome: 2800, riskScore: 58, tenure:  6, upiId: 'priya@upi',  deviceFingerprint: 'DEV-BETA-002'  },
      { workerId: 'WRK-003', name: 'Amit Singh',    phone: '9333333333', city: 'Mumbai', platform: 'zomato',  zoneId: mumWest._id,  avgWeeklyIncome: 4200, riskScore: 35, tenure: 30, upiId: 'amit@upi',   deviceFingerprint: 'DEV-GAMMA-003' },
      { workerId: 'WRK-004', name: 'Suresh Yadav',  phone: '9444444444', city: 'Mumbai', platform: 'swiggy',  zoneId: mumWest._id,  avgWeeklyIncome: 3100, riskScore: 71, tenure:  4, upiId: 'suresh@upi', deviceFingerprint: 'DEV-DELTA-004', fraudFlags: 2 },
      { workerId: 'WRK-005', name: 'Meena Patel',   phone: '9555555555', city: 'Delhi',  platform: 'zomato',  zoneId: delNorth._id, avgWeeklyIncome: 2500, riskScore: 25, tenure: 45, upiId: 'meena@upi',  deviceFingerprint: 'DEV-EPS-005'   },
    ];
    const workers = [];
    for (const wd of workersData) {
      const w = await User.create(wd);
      workers.push(w);
      console.log(`  Worker: ${w.name} city=${w.city} riskScore=${w.riskScore}`);
    }

    // Create active policies
    console.log('[seed] Creating policies...');
    const now       = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7)); // Last Monday
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const tierConfig = {
      basic:    { premium: 29,  benefitCap: 500  },
      standard: { premium: 49,  benefitCap: 1000 },
      premium:  { premium: 79,  benefitCap: 1800 },
    };
    const tiers = ['basic', 'standard', 'premium', 'standard', 'premium'];

    const policies = await Policy.insertMany(
      workers.map((w, i) => ({
        userId:     w._id,
        tier:       tiers[i],
        weekStart,
        weekEnd,
        premium:    tierConfig[tiers[i]].premium,
        benefitCap: tierConfig[tiers[i]].benefitCap,
        status:     'active',
        autoRenew:  true,
      }))
    );
    policies.forEach((p, i) =>
      console.log(`  Policy: ${workers[i].name} tier=${p.tier} premium=Rs.${p.premium} cap=Rs.${p.benefitCap}`)
    );

    console.log('\n[seed] SEED COMPLETE');
    console.log(`  Zones:    ${zones.length}`);
    console.log(`  Admin:    1 (phone: 9999999999)`);
    console.log(`  Workers:  ${workers.length}`);
    console.log(`  Policies: ${policies.length} active`);
    console.log('\n[seed] Get admin JWT: POST /api/auth/send-otp { phone: "9999999999" }');
  } catch (err) {
    console.error('[seed] FAILED:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('[seed] Disconnected');
    process.exit(0);
  }
};

seed();
