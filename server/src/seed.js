require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('./db');
const User = require('./models/User');
const Product = require('./models/Product');

// Images are served by the frontend from client/public/products (relative URLs).
// Admins can replace them with any absolute image URL from the dashboard.
const IMAGES = {
  'Wireless Headphones': 'headphones', 'Mechanical Keyboard': 'keyboard', 'Smart Watch': 'watch',
  'Classic Denim Jacket': 'denim', 'Running Shoes': 'shoes', 'Cotton T-Shirt': 'tshirt',
  'Ceramic Coffee Mug': 'mug', 'Desk Lamp': 'lamp', 'Indoor Plant Pot': 'plant',
  'JavaScript: The Good Parts': 'jsbook', 'Clean Code': 'cleancode', 'Yoga Mat': 'yoga',
};
const withImage = (p) => ({ ...p, image: `/products/${IMAGES[p.name]}.svg` });

const products = [
  { name: 'Wireless Headphones', category: 'Electronics', price: 79.99, countInStock: 25, description: 'Over-ear Bluetooth headphones with 30-hour battery life and active noise cancellation.' },
  { name: 'Mechanical Keyboard', category: 'Electronics', price: 59.5, countInStock: 15, description: 'Compact 75% layout with hot-swappable switches and RGB backlight.' },
  { name: 'Smart Watch', category: 'Electronics', price: 129.0, countInStock: 10, description: 'Fitness tracking, heart-rate monitor and 7-day battery.' },
  { name: 'Classic Denim Jacket', category: 'Clothing', price: 45.0, countInStock: 30, description: 'Timeless washed-blue denim jacket in a relaxed fit.' },
  { name: 'Running Shoes', category: 'Clothing', price: 69.99, countInStock: 20, description: 'Lightweight, breathable running shoes with cushioned sole.' },
  { name: 'Cotton T-Shirt', category: 'Clothing', price: 14.99, countInStock: 100, description: '100% organic cotton crew-neck tee.' },
  { name: 'Ceramic Coffee Mug', category: 'Home', price: 12.0, countInStock: 50, description: 'Hand-glazed 350 ml mug, dishwasher safe.' },
  { name: 'Desk Lamp', category: 'Home', price: 34.99, countInStock: 18, description: 'LED desk lamp with adjustable brightness and colour temperature.' },
  { name: 'Indoor Plant Pot', category: 'Home', price: 19.99, countInStock: 0, description: 'Minimalist ceramic planter with drainage tray.' },
  { name: 'JavaScript: The Good Parts', category: 'Books', price: 24.99, countInStock: 12, description: 'A classic deep dive into the best features of JavaScript.' },
  { name: 'Clean Code', category: 'Books', price: 32.0, countInStock: 8, description: 'A handbook of agile software craftsmanship.' },
  { name: 'Yoga Mat', category: 'Sports', price: 22.5, countInStock: 40, description: 'Non-slip 6 mm mat with carrying strap.' },
];

async function seed() {
  await connectDB();
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';

  await Product.deleteMany({});
  await Product.insertMany(products.map(withImage));

  const passwordHash = await User.hashPassword(password);
  await User.findOneAndUpdate(
    { email },
    { name: 'Admin', email, passwordHash, isAdmin: true },
    { upsert: true, returnDocument: 'after' }
  );

  console.log(`Seeded ${products.length} products and admin user ${email}`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
