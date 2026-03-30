require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const fs = require('fs');
const log = [];
const write = (msg) => { log.push(msg); fs.writeFileSync('C:/Windows/Temp/diag2.txt', log.join('\n')); };

try {
  write('START');
  const mongoose = require('mongoose');
  write('mongoose version: ' + mongoose.version);

  const Zone = require('../models/Zone');
  write('Zone model loaded');

  mongoose.connect(process.env.MONGO_URI)
    .then(() => write('connected'))
    .then(() => Zone.deleteMany({}))
    .then(() => write('cleared'))
    .then(() => {
      // Direct insertOne instead of create to bypass pre-save hook
      return mongoose.connection.collection('zones').insertOne({
        zoneId: 'TEST', name: 'Test Zone', city: 'Delhi', state: 'Delhi', riskScore: 50, isActive: true,
        triggerThresholds: { rainMmPerHr: 20, heatCelsius: 43, aqiSevere: 400 }, createdAt: new Date(), updatedAt: new Date()
      });
    })
    .then((r) => write('insertOne ok: ' + r.insertedId))
    .then(() => Zone.create({ zoneId:'TEST2', name:'Test Zone 2', city:'Mumbai', state:'Maharashtra', riskScore:70, isActive:true }))
    .then((z) => write('Zone.create ok: ' + z._id))
    .then(() => mongoose.disconnect())
    .then(() => { write('DONE'); process.exit(0); })
    .catch((err) => { write('ERROR: ' + err.message + '\n' + err.stack); process.exit(1); });
} catch(e) {
  write('SYNC ERROR: ' + e.message + '\n' + e.stack);
  process.exit(1);
}
