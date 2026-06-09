const mongoose = require('mongoose');
require('dotenv').config();

const User     = require('./models/User');
const Product  = require('./models/Product');
const Customer = require('./models/Customer');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  await User.deleteOne({ username: 'admin' });
  console.log('! Cleared existing admin');

  await User.create({
    fullName: 'System Administrator',
    username: 'admin',
    password: 'Admin@1234',
    pin:      '123456',
    role:     'admin',
  });
  console.log('✓ Admin user created — username: admin / password: Admin@1234');

  const products = [
    { sku: 'MED-001',  name: 'Amoxicillin 250mg',   genericName: 'Amoxicillin',    category: 'Medication', unit: 'tablet', salePrice: 5,   costPrice: 2,   reorderPoint: 50,  currentStock: 200, lotTracking: true  },
    { sku: 'MED-002',  name: 'Ivermectin 1%',        genericName: 'Ivermectin',     category: 'Medication', unit: 'ml',     salePrice: 120, costPrice: 60,  reorderPoint: 10,  currentStock: 45,  lotTracking: true  },
    { sku: 'VAC-001',  name: 'Rabies Vaccine',        genericName: 'Rabies Antigen', category: 'Vaccine',   unit: 'vial',   salePrice: 350, costPrice: 180, reorderPoint: 20,  currentStock: 8,   lotTracking: true  },
    { sku: 'FEED-001', name: 'Royal Canin Adult Dog', genericName: '',               category: 'Feed',       unit: 'kg',     salePrice: 250, costPrice: 180, reorderPoint: 5,   currentStock: 0,   lotTracking: false },
    { sku: 'SUP-001',  name: 'Surgical Gloves (M)',   genericName: '',               category: 'Supplies',   unit: 'piece',  salePrice: 15,  costPrice: 8,   reorderPoint: 100, currentStock: 500, lotTracking: false },
    { sku: 'CS-001',   name: 'Ketamine 10%',          genericName: 'Ketamine HCl',   category: 'CS',         unit: 'vial',   salePrice: 800, costPrice: 400, reorderPoint: 5,   currentStock: 3,   lotTracking: true, controlledSubstance: true },
  ];

  for (const p of products) {
    await Product.findOneAndUpdate({ sku: p.sku }, p, { upsert: true, new: true });
  }
  console.log('✓ Sample products created');

  const customers = [
    { firstName: 'Ahmed',    lastName: 'Khan',  phone: '0300-1234567', email: 'ahmed@example.com',  address: 'Model Town, Lahore'         },
    { firstName: 'Fatima',   lastName: 'Ali',   phone: '0321-7654321', email: 'fatima@example.com', address: 'DHA Phase 5, Karachi'        },
    { firstName: 'Muhammad', lastName: 'Usman', phone: '0333-9876543', address: 'Satellite Town, Rawalpindi' },
  ];

  for (const c of customers) {
    await Customer.findOneAndUpdate({ phone: c.phone }, c, { upsert: true, new: true });
  }
  console.log('✓ Sample customers created');

  console.log('\n✅ Seed complete! Login with admin / Admin@1234\n');
  process.exit(0);
};

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});