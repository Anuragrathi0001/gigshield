require('dotenv').config();
const mongoose = require('mongoose');
const Zone = require('./models/Zone');

mongoose.connect(process.env.MONGO_URI)
.then(async () => {
  console.log("Connected to MongoDB:", process.env.MONGO_URI);
  const zones = [
    { 
      zoneId: "DEL-01",
      name: "Delhi NCR Central", 
      city: "Delhi", 
      state: "Delhi",
      isActive: true, 
      riskScore: 65,
      thresholds: { rainMmPerHr: 20, heatCelsius: 40, aqiSevere: 300 },
      coordinates: { type: "Polygon", coordinates: [[[0,0], [0,1], [1,1], [1,0], [0,0]]] } 
    },
    { 
      zoneId: "DEL-02",
      name: "South Delhi", 
      city: "Delhi", 
      state: "Delhi",
      isActive: true, 
      riskScore: 70,
      thresholds: { rainMmPerHr: 15, heatCelsius: 42, aqiSevere: 300 },
      coordinates: { type: "Polygon", coordinates: [[[0,0], [0,1], [1,1], [1,0], [0,0]]] } 
    },
    { 
      zoneId: "MUM-01",
      name: "Mumbai Suburban", 
      city: "Mumbai",
      state: "Maharashtra",
      isActive: true, 
      riskScore: 60,
      thresholds: { rainMmPerHr: 25, heatCelsius: 38, aqiSevere: 250 },
      coordinates: { type: "Polygon", coordinates: [[[0,0], [0,1], [1,1], [1,0], [0,0]]] } 
    }
  ];
  try {
    const existing = await Zone.countDocuments();
    if(existing === 0) {
      await Zone.insertMany(zones);
      console.log("Successfully seeded Delhi and Mumbai zones!");
    } else {
      console.log("Zones already exist in the database! Count:", existing);
      // Wait, if existing > 0 but they are not 'Delhi', we should add Delhi if missing.
      const delhiZones = await Zone.countDocuments({ city: "Delhi" });
      if(delhiZones === 0) {
        await Zone.insertMany(zones.filter(z => z.city === "Delhi"));
        console.log("Seeded previously missing Delhi zones!");
      }
    }
  } catch(e) { console.error("Error seeding:", e); }
  process.exit();
}).catch(console.error);
