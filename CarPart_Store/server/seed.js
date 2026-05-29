require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const User = require('./models/User')
const Part = require('./models/Part')
const Settings = require('./models/Settings')

const parts = [
  // ── Porsche (25) ──────────────────────────────────────────────
  { code: 'POR-001', brand: 'porsche', name: 'Front Brake Pad Set', category: 'Brakes', manufacturer: 'Brembo', price: 180, stock: 25, weightKg: 1.2 },
  { code: 'POR-002', brand: 'porsche', name: 'Rear Brake Pad Set', category: 'Brakes', manufacturer: 'Brembo', price: 165, stock: 20, weightKg: 1.1 },
  { code: 'POR-003', brand: 'porsche', name: 'Front Brake Disc Set', category: 'Brakes', manufacturer: 'Brembo', price: 290, stock: 14, weightKg: 5.8 },
  { code: 'POR-004', brand: 'porsche', name: 'Rear Brake Disc Set', category: 'Brakes', manufacturer: 'ATE', price: 245, stock: 12, weightKg: 4.2 },
  { code: 'POR-005', brand: 'porsche', name: 'Brake Master Cylinder', category: 'Brakes', manufacturer: 'Bosch', price: 195, stock: 7, weightKg: 1.5 },
  { code: 'POR-006', brand: 'porsche', name: 'Oil Filter', category: 'Filters', manufacturer: 'Mann', price: 28, stock: 80, weightKg: 0.3 },
  { code: 'POR-007', brand: 'porsche', name: 'Air Filter', category: 'Filters', manufacturer: 'Mann', price: 45, stock: 60, weightKg: 0.4 },
  { code: 'POR-008', brand: 'porsche', name: 'Cabin Air Filter', category: 'Filters', manufacturer: 'Mahle', price: 52, stock: 55, weightKg: 0.2 },
  { code: 'POR-009', brand: 'porsche', name: 'Fuel Filter', category: 'Filters', manufacturer: 'Bosch', price: 65, stock: 40, weightKg: 0.3 },
  { code: 'POR-010', brand: 'porsche', name: 'Spark Plug Set', category: 'Electrical', manufacturer: 'NGK', price: 95, stock: 40, weightKg: 0.4 },
  { code: 'POR-011', brand: 'porsche', name: 'Alternator 150A', category: 'Electrical', manufacturer: 'Valeo', price: 520, stock: 5, weightKg: 6.1 },
  { code: 'POR-012', brand: 'porsche', name: 'Ignition Coil', category: 'Electrical', manufacturer: 'Bosch', price: 145, stock: 18, weightKg: 0.5 },
  { code: 'POR-013', brand: 'porsche', name: 'Lambda Sensor', category: 'Electrical', manufacturer: 'Bosch', price: 185, stock: 14, weightKg: 0.3 },
  { code: 'POR-014', brand: 'porsche', name: 'Timing Belt Kit', category: 'Engine', manufacturer: 'Continental', price: 320, stock: 12, weightKg: 1.8 },
  { code: 'POR-015', brand: 'porsche', name: 'Water Pump', category: 'Engine', manufacturer: 'Hepu', price: 210, stock: 10, weightKg: 1.5 },
  { code: 'POR-016', brand: 'porsche', name: 'Thermostat', category: 'Engine', manufacturer: 'Wahler', price: 85, stock: 30, weightKg: 0.4 },
  { code: 'POR-017', brand: 'porsche', name: 'Engine Mount', category: 'Engine', manufacturer: 'Lemforder', price: 120, stock: 22, weightKg: 2.1 },
  { code: 'POR-018', brand: 'porsche', name: 'Fuel Pressure Regulator', category: 'Engine', manufacturer: 'Bosch', price: 155, stock: 9, weightKg: 0.4 },
  { code: 'POR-019', brand: 'porsche', name: 'Rear Shock Absorber', category: 'Suspension', manufacturer: 'Bilstein', price: 410, stock: 8, weightKg: 3.5 },
  { code: 'POR-020', brand: 'porsche', name: 'Front Shock Absorber', category: 'Suspension', manufacturer: 'Bilstein', price: 390, stock: 9, weightKg: 3.2 },
  { code: 'POR-021', brand: 'porsche', name: 'Stabilizer Bar Link', category: 'Suspension', manufacturer: 'Meyle', price: 75, stock: 35, weightKg: 0.6 },
  { code: 'POR-022', brand: 'porsche', name: 'Control Arm', category: 'Suspension', manufacturer: 'Lemforder', price: 280, stock: 11, weightKg: 3.0 },
  { code: 'POR-023', brand: 'porsche', name: 'Clutch Kit', category: 'Transmission', manufacturer: 'LuK', price: 480, stock: 6, weightKg: 7.5 },
  { code: 'POR-024', brand: 'porsche', name: 'CV Joint Boot Kit', category: 'Transmission', manufacturer: 'GKN', price: 65, stock: 28, weightKg: 0.8 },
  { code: 'POR-025', brand: 'porsche', name: 'Gearbox Mount', category: 'Transmission', manufacturer: 'Lemforder', price: 95, stock: 15, weightKg: 1.2 },

  // ── Mercedes (25) ─────────────────────────────────────────────
  { code: 'MER-001', brand: 'mercedes', name: 'Brake Disc Set', category: 'Brakes', manufacturer: 'Bosch', price: 145, stock: 30, weightKg: 4.5 },
  { code: 'MER-002', brand: 'mercedes', name: 'Front Brake Pad Set', category: 'Brakes', manufacturer: 'Brembo', price: 155, stock: 28, weightKg: 1.3 },
  { code: 'MER-003', brand: 'mercedes', name: 'Rear Brake Pad Set', category: 'Brakes', manufacturer: 'Bosch', price: 125, stock: 32, weightKg: 1.1 },
  { code: 'MER-004', brand: 'mercedes', name: 'Brake Caliper', category: 'Brakes', manufacturer: 'ATE', price: 285, stock: 10, weightKg: 3.8 },
  { code: 'MER-005', brand: 'mercedes', name: 'Air Filter', category: 'Filters', manufacturer: 'Mann', price: 35, stock: 60, weightKg: 0.2 },
  { code: 'MER-006', brand: 'mercedes', name: 'Oil Filter', category: 'Filters', manufacturer: 'Mann', price: 30, stock: 90, weightKg: 0.3 },
  { code: 'MER-007', brand: 'mercedes', name: 'Cabin Air Filter', category: 'Filters', manufacturer: 'Mahle', price: 42, stock: 55, weightKg: 0.2 },
  { code: 'MER-008', brand: 'mercedes', name: 'Fuel Filter', category: 'Filters', manufacturer: 'Bosch', price: 58, stock: 45, weightKg: 0.3 },
  { code: 'MER-009', brand: 'mercedes', name: 'Alternator 120A', category: 'Electrical', manufacturer: 'Valeo', price: 290, stock: 8, weightKg: 5.2 },
  { code: 'MER-010', brand: 'mercedes', name: 'Starter Motor', category: 'Electrical', manufacturer: 'Bosch', price: 320, stock: 7, weightKg: 5.8 },
  { code: 'MER-011', brand: 'mercedes', name: 'Ignition Coil', category: 'Electrical', manufacturer: 'Bosch', price: 135, stock: 20, weightKg: 0.5 },
  { code: 'MER-012', brand: 'mercedes', name: 'Oxygen Sensor', category: 'Electrical', manufacturer: 'Bosch', price: 175, stock: 15, weightKg: 0.3 },
  { code: 'MER-013', brand: 'mercedes', name: 'Headlight Assembly', category: 'Electrical', manufacturer: 'Hella', price: 520, stock: 4, weightKg: 4.2 },
  { code: 'MER-014', brand: 'mercedes', name: 'Fuel Pump', category: 'Engine', manufacturer: 'Bosch', price: 210, stock: 15, weightKg: 0.8 },
  { code: 'MER-015', brand: 'mercedes', name: 'Water Pump', category: 'Engine', manufacturer: 'Graf', price: 185, stock: 12, weightKg: 1.4 },
  { code: 'MER-016', brand: 'mercedes', name: 'Timing Chain Kit', category: 'Engine', manufacturer: 'INA', price: 420, stock: 6, weightKg: 2.5 },
  { code: 'MER-017', brand: 'mercedes', name: 'Engine Oil Cooler', category: 'Engine', manufacturer: 'Nissens', price: 175, stock: 9, weightKg: 1.8 },
  { code: 'MER-018', brand: 'mercedes', name: 'Thermostat', category: 'Engine', manufacturer: 'Wahler', price: 78, stock: 35, weightKg: 0.3 },
  { code: 'MER-019', brand: 'mercedes', name: 'Front Shock Absorber', category: 'Suspension', manufacturer: 'Sachs', price: 360, stock: 10, weightKg: 4.2 },
  { code: 'MER-020', brand: 'mercedes', name: 'Rear Shock Absorber', category: 'Suspension', manufacturer: 'Sachs', price: 340, stock: 10, weightKg: 3.9 },
  { code: 'MER-021', brand: 'mercedes', name: 'Ball Joint', category: 'Suspension', manufacturer: 'Lemforder', price: 95, stock: 22, weightKg: 0.8 },
  { code: 'MER-022', brand: 'mercedes', name: 'Tie Rod End', category: 'Suspension', manufacturer: 'Meyle', price: 80, stock: 28, weightKg: 0.6 },
  { code: 'MER-023', brand: 'mercedes', name: 'Clutch Kit', category: 'Transmission', manufacturer: 'Sachs', price: 520, stock: 5, weightKg: 8.0 },
  { code: 'MER-024', brand: 'mercedes', name: 'Automatic Transmission Filter', category: 'Transmission', manufacturer: 'Mann', price: 65, stock: 30, weightKg: 0.5 },
  { code: 'MER-025', brand: 'mercedes', name: 'Driveshaft Boot', category: 'Transmission', manufacturer: 'GKN', price: 55, stock: 40, weightKg: 0.8 },

  // ── BMW (25) ───────────────────────────────────────────────────
  { code: 'BMW-001', brand: 'bmw', name: 'Brake Caliper Front', category: 'Brakes', manufacturer: 'ATE', price: 230, stock: 18, weightKg: 2.8 },
  { code: 'BMW-002', brand: 'bmw', name: 'Front Brake Pad Set', category: 'Brakes', manufacturer: 'Brembo', price: 175, stock: 25, weightKg: 1.3 },
  { code: 'BMW-003', brand: 'bmw', name: 'Rear Brake Pad Set', category: 'Brakes', manufacturer: 'ATE', price: 140, stock: 30, weightKg: 1.1 },
  { code: 'BMW-004', brand: 'bmw', name: 'Brake Disc Set', category: 'Brakes', manufacturer: 'Zimmermann', price: 210, stock: 16, weightKg: 5.2 },
  { code: 'BMW-005', brand: 'bmw', name: 'Oil Filter', category: 'Filters', manufacturer: 'Mann', price: 22, stock: 100, weightKg: 0.3 },
  { code: 'BMW-006', brand: 'bmw', name: 'Air Filter', category: 'Filters', manufacturer: 'Mann', price: 38, stock: 65, weightKg: 0.4 },
  { code: 'BMW-007', brand: 'bmw', name: 'Cabin Air Filter', category: 'Filters', manufacturer: 'Mahle', price: 45, stock: 58, weightKg: 0.2 },
  { code: 'BMW-008', brand: 'bmw', name: 'Fuel Filter', category: 'Filters', manufacturer: 'Bosch', price: 55, stock: 42, weightKg: 0.3 },
  { code: 'BMW-009', brand: 'bmw', name: 'Headlight Assembly', category: 'Electrical', manufacturer: 'Hella', price: 480, stock: 6, weightKg: 3.1 },
  { code: 'BMW-010', brand: 'bmw', name: 'Alternator 180A', category: 'Electrical', manufacturer: 'Valeo', price: 460, stock: 7, weightKg: 6.5 },
  { code: 'BMW-011', brand: 'bmw', name: 'Starter Motor', category: 'Electrical', manufacturer: 'Bosch', price: 295, stock: 9, weightKg: 5.4 },
  { code: 'BMW-012', brand: 'bmw', name: 'Ignition Coil', category: 'Electrical', manufacturer: 'NGK', price: 115, stock: 24, weightKg: 0.4 },
  { code: 'BMW-013', brand: 'bmw', name: 'Battery 80Ah', category: 'Electrical', manufacturer: 'Varta', price: 175, stock: 12, weightKg: 18.0 },
  { code: 'BMW-014', brand: 'bmw', name: 'Water Pump', category: 'Engine', manufacturer: 'Hepu', price: 195, stock: 14, weightKg: 1.5 },
  { code: 'BMW-015', brand: 'bmw', name: 'Timing Chain', category: 'Engine', manufacturer: 'Iwis', price: 285, stock: 8, weightKg: 1.2 },
  { code: 'BMW-016', brand: 'bmw', name: 'VANOS Solenoid', category: 'Engine', manufacturer: 'Febi', price: 145, stock: 11, weightKg: 0.6 },
  { code: 'BMW-017', brand: 'bmw', name: 'Valve Cover Gasket', category: 'Engine', manufacturer: 'Elring', price: 85, stock: 28, weightKg: 0.5 },
  { code: 'BMW-018', brand: 'bmw', name: 'CV Joint Kit', category: 'Suspension', manufacturer: 'GKN', price: 175, stock: 22, weightKg: 2.0 },
  { code: 'BMW-019', brand: 'bmw', name: 'Front Strut', category: 'Suspension', manufacturer: 'Bilstein', price: 320, stock: 10, weightKg: 4.5 },
  { code: 'BMW-020', brand: 'bmw', name: 'Rear Strut', category: 'Suspension', manufacturer: 'Bilstein', price: 295, stock: 10, weightKg: 4.1 },
  { code: 'BMW-021', brand: 'bmw', name: 'Control Arm Bush', category: 'Suspension', manufacturer: 'Lemforder', price: 65, stock: 38, weightKg: 0.5 },
  { code: 'BMW-022', brand: 'bmw', name: 'Clutch Kit', category: 'Transmission', manufacturer: 'Sachs', price: 445, stock: 6, weightKg: 7.8 },
  { code: 'BMW-023', brand: 'bmw', name: 'DSG Filter Kit', category: 'Transmission', manufacturer: 'Mann', price: 95, stock: 20, weightKg: 0.8 },
  { code: 'BMW-024', brand: 'bmw', name: 'Flywheel', category: 'Transmission', manufacturer: 'LuK', price: 380, stock: 7, weightKg: 6.5 },
  { code: 'BMW-025', brand: 'bmw', name: 'Transmission Mount', category: 'Transmission', manufacturer: 'Febi', price: 75, stock: 25, weightKg: 1.1 },

  // ── Audi (25) ─────────────────────────────────────────────────
  { code: 'AUD-001', brand: 'audi', name: 'Front Brake Pad Set', category: 'Brakes', manufacturer: 'Brembo', price: 165, stock: 35, weightKg: 1.2 },
  { code: 'AUD-002', brand: 'audi', name: 'Rear Brake Disc Set', category: 'Brakes', manufacturer: 'ATE', price: 138, stock: 28, weightKg: 3.8 },
  { code: 'AUD-003', brand: 'audi', name: 'Front Brake Disc Set', category: 'Brakes', manufacturer: 'Zimmermann', price: 195, stock: 20, weightKg: 5.0 },
  { code: 'AUD-004', brand: 'audi', name: 'Brake Fluid DOT4 1L', category: 'Brakes', manufacturer: 'ATE', price: 22, stock: 90, weightKg: 1.1 },
  { code: 'AUD-005', brand: 'audi', name: 'Cabin Air Filter', category: 'Filters', manufacturer: 'Mahle', price: 30, stock: 70, weightKg: 0.2 },
  { code: 'AUD-006', brand: 'audi', name: 'Oil Filter', category: 'Filters', manufacturer: 'Mann', price: 25, stock: 95, weightKg: 0.3 },
  { code: 'AUD-007', brand: 'audi', name: 'Air Filter', category: 'Filters', manufacturer: 'Mahle', price: 42, stock: 58, weightKg: 0.4 },
  { code: 'AUD-008', brand: 'audi', name: 'Fuel Filter', category: 'Filters', manufacturer: 'Bosch', price: 55, stock: 44, weightKg: 0.3 },
  { code: 'AUD-009', brand: 'audi', name: 'Ignition Coil Set', category: 'Electrical', manufacturer: 'Bosch', price: 260, stock: 20, weightKg: 0.9 },
  { code: 'AUD-010', brand: 'audi', name: 'Alternator 150A', category: 'Electrical', manufacturer: 'Valeo', price: 430, stock: 7, weightKg: 6.0 },
  { code: 'AUD-011', brand: 'audi', name: 'Headlight Assembly', category: 'Electrical', manufacturer: 'Hella', price: 580, stock: 4, weightKg: 4.5 },
  { code: 'AUD-012', brand: 'audi', name: 'Lambda Sensor', category: 'Electrical', manufacturer: 'Bosch', price: 160, stock: 16, weightKg: 0.3 },
  { code: 'AUD-013', brand: 'audi', name: 'Battery 72Ah', category: 'Electrical', manufacturer: 'Varta', price: 155, stock: 13, weightKg: 17.0 },
  { code: 'AUD-014', brand: 'audi', name: 'Water Pump', category: 'Engine', manufacturer: 'Hepu', price: 195, stock: 14, weightKg: 1.5 },
  { code: 'AUD-015', brand: 'audi', name: 'Timing Belt Kit', category: 'Engine', manufacturer: 'Gates', price: 295, stock: 9, weightKg: 1.9 },
  { code: 'AUD-016', brand: 'audi', name: 'Camshaft Adjuster', category: 'Engine', manufacturer: 'INA', price: 185, stock: 8, weightKg: 0.9 },
  { code: 'AUD-017', brand: 'audi', name: 'Oil Pressure Switch', category: 'Engine', manufacturer: 'Febi', price: 35, stock: 55, weightKg: 0.1 },
  { code: 'AUD-018', brand: 'audi', name: 'Fuel Pressure Regulator', category: 'Engine', manufacturer: 'Bosch', price: 145, stock: 11, weightKg: 0.4 },
  { code: 'AUD-019', brand: 'audi', name: 'Front Shock Absorber', category: 'Suspension', manufacturer: 'Bilstein', price: 345, stock: 10, weightKg: 4.0 },
  { code: 'AUD-020', brand: 'audi', name: 'Rear Shock Absorber', category: 'Suspension', manufacturer: 'Bilstein', price: 315, stock: 11, weightKg: 3.7 },
  { code: 'AUD-021', brand: 'audi', name: 'Control Arm', category: 'Suspension', manufacturer: 'Lemforder', price: 195, stock: 16, weightKg: 2.8 },
  { code: 'AUD-022', brand: 'audi', name: 'Anti-Roll Bar Link', category: 'Suspension', manufacturer: 'Meyle', price: 45, stock: 42, weightKg: 0.5 },
  { code: 'AUD-023', brand: 'audi', name: 'Clutch Kit', category: 'Transmission', manufacturer: 'LuK', price: 420, stock: 6, weightKg: 7.2 },
  { code: 'AUD-024', brand: 'audi', name: 'DSG Service Kit', category: 'Transmission', manufacturer: 'Mann', price: 110, stock: 18, weightKg: 1.0 },
  { code: 'AUD-025', brand: 'audi', name: 'Driveshaft', category: 'Transmission', manufacturer: 'GKN', price: 485, stock: 5, weightKg: 6.8 },

  // ── Volkswagen (25) ───────────────────────────────────────────
  { code: 'VW-001', brand: 'volkswagen', name: 'Front Brake Pad Set', category: 'Brakes', manufacturer: 'Bosch', price: 120, stock: 45, weightKg: 1.2 },
  { code: 'VW-002', brand: 'volkswagen', name: 'Rear Brake Pad Set', category: 'Brakes', manufacturer: 'Bosch', price: 105, stock: 48, weightKg: 1.0 },
  { code: 'VW-003', brand: 'volkswagen', name: 'Front Brake Disc Set', category: 'Brakes', manufacturer: 'Zimmermann', price: 155, stock: 30, weightKg: 4.8 },
  { code: 'VW-004', brand: 'volkswagen', name: 'Brake Caliper', category: 'Brakes', manufacturer: 'ATE', price: 215, stock: 12, weightKg: 3.5 },
  { code: 'VW-005', brand: 'volkswagen', name: 'Oil Filter', category: 'Filters', manufacturer: 'Mann', price: 18, stock: 120, weightKg: 0.3 },
  { code: 'VW-006', brand: 'volkswagen', name: 'Air Filter', category: 'Filters', manufacturer: 'Mann', price: 28, stock: 85, weightKg: 0.4 },
  { code: 'VW-007', brand: 'volkswagen', name: 'Cabin Air Filter', category: 'Filters', manufacturer: 'Mahle', price: 32, stock: 75, weightKg: 0.2 },
  { code: 'VW-008', brand: 'volkswagen', name: 'Fuel Filter', category: 'Filters', manufacturer: 'Bosch', price: 45, stock: 60, weightKg: 0.3 },
  { code: 'VW-009', brand: 'volkswagen', name: 'Alternator 120A', category: 'Electrical', manufacturer: 'Valeo', price: 285, stock: 10, weightKg: 5.5 },
  { code: 'VW-010', brand: 'volkswagen', name: 'Ignition Coil', category: 'Electrical', manufacturer: 'Bosch', price: 95, stock: 28, weightKg: 0.4 },
  { code: 'VW-011', brand: 'volkswagen', name: 'Starter Motor', category: 'Electrical', manufacturer: 'Bosch', price: 265, stock: 11, weightKg: 5.0 },
  { code: 'VW-012', brand: 'volkswagen', name: 'Glow Plug Set', category: 'Electrical', manufacturer: 'NGK', price: 120, stock: 20, weightKg: 0.6 },
  { code: 'VW-013', brand: 'volkswagen', name: 'Exhaust Manifold', category: 'Engine', manufacturer: 'Walker', price: 310, stock: 10, weightKg: 4.2 },
  { code: 'VW-014', brand: 'volkswagen', name: 'Radiator', category: 'Engine', manufacturer: 'Valeo', price: 245, stock: 9, weightKg: 3.8 },
  { code: 'VW-015', brand: 'volkswagen', name: 'Water Pump', category: 'Engine', manufacturer: 'Hepu', price: 155, stock: 18, weightKg: 1.4 },
  { code: 'VW-016', brand: 'volkswagen', name: 'Timing Belt Kit', category: 'Engine', manufacturer: 'Continental', price: 265, stock: 13, weightKg: 1.7 },
  { code: 'VW-017', brand: 'volkswagen', name: 'Thermostat', category: 'Engine', manufacturer: 'Wahler', price: 65, stock: 45, weightKg: 0.3 },
  { code: 'VW-018', brand: 'volkswagen', name: 'Fuel Pump', category: 'Engine', manufacturer: 'Bosch', price: 185, stock: 14, weightKg: 0.7 },
  { code: 'VW-019', brand: 'volkswagen', name: 'Front Strut Assembly', category: 'Suspension', manufacturer: 'Sachs', price: 275, stock: 12, weightKg: 5.0 },
  { code: 'VW-020', brand: 'volkswagen', name: 'Rear Shock Absorber', category: 'Suspension', manufacturer: 'Sachs', price: 220, stock: 15, weightKg: 3.6 },
  { code: 'VW-021', brand: 'volkswagen', name: 'Control Arm', category: 'Suspension', manufacturer: 'Lemforder', price: 165, stock: 18, weightKg: 2.6 },
  { code: 'VW-022', brand: 'volkswagen', name: 'Wheel Bearing Kit', category: 'Suspension', manufacturer: 'FAG', price: 95, stock: 30, weightKg: 1.8 },
  { code: 'VW-023', brand: 'volkswagen', name: 'Clutch Kit', category: 'Transmission', manufacturer: 'LuK', price: 380, stock: 7, weightKg: 5.5 },
  { code: 'VW-024', brand: 'volkswagen', name: 'DSG Fluid Kit', category: 'Transmission', manufacturer: 'Mann', price: 85, stock: 25, weightKg: 1.0 },
  { code: 'VW-025', brand: 'volkswagen', name: 'Driveshaft', category: 'Transmission', manufacturer: 'GKN', price: 385, stock: 8, weightKg: 6.2 },
]

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI)

  await User.deleteMany({ email: { $in: ['admin@carparts.com', 'client@carparts.com'] } })
  await Part.deleteMany({})

  await User.create([
    {
      name: 'Admin',
      email: 'admin@carparts.com',
      passwordHash: await bcrypt.hash('12345678', 10),
      role: 'admin',
      discountTier: null,
      apiKey: crypto.randomBytes(32).toString('hex'),
    },
    {
      name: 'Client',
      email: 'client@carparts.com',
      passwordHash: await bcrypt.hash('12345678', 10),
      role: 'client',
      discountTier: 'gold',
      address: { city: 'Durres', lat: 41.323, lng: 19.455 },
      apiKey: crypto.randomBytes(32).toString('hex'),
    },
  ])

  await Part.insertMany(parts)
  console.log(`✓ ${parts.length} parts seeded (${parts.length / 5} per brand)`)

  await Settings.deleteMany({})
  await Settings.create({
    warehouseLocation: { lat: 41.3275, lng: 19.8187 },
    shippingRatePerKm: 0.5,
    discountTiers: { bronze: 5, silver: 10, gold: 15 },
  })

  console.log('✓ admin@carparts.com  /  12345678  (role: admin)')
  console.log('✓ client@carparts.com /  12345678  (role: client, tier: gold)')
  process.exit(0)
}

seed().catch(e => { console.error(e); process.exit(1) })
