# MERN Shop — Week 4 Capstone

A full-stack e-commerce web application built with **MongoDB, Express, React and Node.js**.

**Live demo:** https://mern-shop-woad.vercel.app · **API:** https://mern-shop-wisd.onrender.com/api/health · **Repository:** https://github.com/sumoksh1/mern-shop

![Home page](docs/screenshot-home.png)

## Features

**Shoppers**
- Sign up / log in with JWT authentication (passwords hashed with bcrypt)
- Browse products with search, category filters and pagination
- Product detail pages with live stock levels
- Shopping cart (persisted in `localStorage`, capped at available stock)
- Checkout with shipping address, order history under **My Orders**

**Admins**
- Dashboard to create, edit and delete products
- View all orders and update their status (pending → processing → shipped → delivered / cancelled)
- Cancelling an order returns its items to stock

**Security & correctness**
- Order totals are recomputed on the server from database prices, so the client can't change what it pays
- Stock is reserved atomically when an order is placed, so two buyers can't buy the last item
- Role-based route protection on both the API (`protect`, `admin` middleware) and the UI (`ProtectedRoute`, `AdminRoute`)
- CORS restricted to the configured frontend origin

## Tech stack

| Layer    | Tools |
|----------|-------|
| Frontend | React 19, Vite, React Router, Axios, Context API + `useReducer` |
| Backend  | Node.js, Express 5, Mongoose, JSON Web Tokens, bcryptjs |
| Database | MongoDB Atlas |
| Testing  | Vitest, Supertest, mongodb-memory-server, React Testing Library |
| Hosting  | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Project structure

```
mern-shop/
├── server/                 Express API
│   ├── src/
│   │   ├── models/         User, Product, Order (Mongoose schemas)
│   │   ├── routes/         auth, products, orders
│   │   ├── middleware/     JWT auth, admin guard, error handler
│   │   ├── app.js          Express app (exported for tests)
│   │   ├── index.js        Entry point: connects to MongoDB, starts server
│   │   └── seed.js         Sample products + admin user
│   └── tests/              API tests (in-memory MongoDB)
└── client/                 React SPA
    ├── public/products/    Product images
    └── src/
        ├── api/            Axios instance with auth header
        ├── context/        AuthContext, CartContext, cart reducer
        ├── components/     Navbar, ProductCard, route guards, …
        ├── pages/          Home, ProductDetail, Cart, Checkout, MyOrders, auth, admin/
        └── test/           Component and reducer tests
```

## API reference

Base URL: `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Create account → `{ user, token }` |
| POST | `/auth/login` | Public | Log in → `{ user, token }` |
| GET | `/auth/me` | User | Current user |
| GET | `/products?q=&category=&page=&limit=` | Public | List products |
| GET | `/products/:id` | Public | Product details |
| POST | `/products` | Admin | Create product |
| PUT | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Delete product |
| POST | `/orders` | User | Place order `{ items: [{ product, qty }], shippingAddress }` |
| GET | `/orders/mine` | User | My orders |
| GET | `/orders` | Admin | All orders |
| PUT | `/orders/:id/status` | Admin | Update status `{ status }` |

## Running locally

Requirements: Node.js 18+ and a MongoDB connection string (for example, a free MongoDB Atlas cluster).

```bash
# 1. Backend
cd server
cp .env.example .env        # then fill in MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run seed                # loads sample products and creates the admin user
npm run dev                 # http://localhost:5050

# 2. Frontend (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5050
npm install
npm run dev                 # http://localhost:5173
```

Log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set to open the admin dashboard.

### Environment variables

| Variable | Where | Description |
|----------|-------|-------------|
| `MONGO_URI` | server | MongoDB connection string |
| `JWT_SECRET` | server | Long random string used to sign tokens |
| `CLIENT_URL` | server | Allowed frontend origin(s), comma-separated |
| `PORT` | server | API port (Render sets this automatically) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | server | Admin account created by `npm run seed` |
| `VITE_API_URL` | client | Backend URL, no trailing slash |

## Testing

```bash
cd server && npm test   # 10 API tests against an in-memory MongoDB
cd client && npm test   # 8 tests: cart reducer, ProductCard, login flow
```

## Deployment

1. **MongoDB Atlas:** create a free M0 cluster, add a database user, and under *Network Access* allow `0.0.0.0/0` so Render can connect. Copy the connection string.
2. **Render (backend):** *New → Web Service* from this GitHub repo.
   - Root directory: `server` · Build: `npm install` · Start: `npm start`
   - Health check path: `/api/health`
   - Environment: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (the Vercel URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`
   - Seed once from your machine: `cd server && npm run seed` with the Atlas `MONGO_URI` in `.env`
3. **Vercel (frontend):** *Add New → Project* from this repo.
   - Root directory: `client` · Framework preset: Vite
   - Environment: `VITE_API_URL` = the Render URL
   - `client/vercel.json` rewrites all routes to `index.html`, so refreshing deep links works
4. Set `CLIENT_URL` on Render to the final Vercel URL and redeploy.

> Render's free tier sleeps after inactivity, so the first request can take up to about a minute.
