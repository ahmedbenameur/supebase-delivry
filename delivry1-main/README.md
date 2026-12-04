# كولني — Koulni 🛵🍔

A bilingual (**Arabic RTL / French LTR**) multi-category delivery platform built exclusively for **Bir Ali Ben Khalifa (بئر علي بن خليفة)**, Sfax, Tunisia.

---

## Project Overview

**Koulni** connects local customers, merchants (restaurants, groceries, pharmacies, and local shops), delivery couriers, and platform administrators inside Bir Ali Ben Khalifa using **four completely separate, role-isolated web applications** served over a single Express + TypeScript backend and atomic JSON database (`data/koulni_db.json`).

### Architecture: Four Independent Interfaces
Each role has its own dedicated login page, layout, sidebar/navigation, routes, and backend access rules — there is no shared dashboard or cross-role switcher:

| Portal | Login URL | Application Base URL | Role Access |
| --- | --- | --- | --- |
| **Customer** | `/customer/login` | `/customer` | `customer` (public storefront browsing; login required for checkout, orders, profile, support) |
| **Courier** | `/courier/login` | `/courier` | `delivery` |
| **Restaurant / Store** | `/restaurant/login` | `/restaurant` | `restaurant` (scoped strictly to the owner's store) |
| **Administration** | `/admin/login` | `/admin` | `admin` |

### Key Capabilities
- **Customer Application (`/customer`)**:
  - Browse restaurants, groceries, pharmacies, and shops with search, category filters, and special offers.
  - Persistent shopping cart, Cash on Delivery checkout, saved Bir Ali neighborhood addresses, live order tracking modal, and customer support tickets.
- **Courier Application (`/courier`)**:
  - Private driver dashboard showing available requests, active deliveries, completed/cancelled history, earnings, and cash-to-handover summary.
  - Interactive Bir Ali Ben Khalifa route map (`DeliveryRouteMap`), availability switcher (`available`, `busy`, `offline`), and atomic concurrency-safe claiming (`AsyncMutex` + disk lock).
  - **Strict 5-Step Sequential Delivery Workflow**:
    1. `waiting_for_driver` — Ready for driver pickup
    2. `accepted_by_driver` — Exclusively claimed by one driver
    3. `picked_up` — Picked up from store
    4. `on_the_way` — On the way to customer
    5. `delivered` — Delivered successfully & cash collected
- **Restaurant Application (`/restaurant`)**:
  - Receives only **admin-approved** orders for its own `restaurantId`, with customer PII (full phone number and street address) masked and reserved for the assigned courier.
  - Accept/reject orders, manage preparation states, create/edit/delete menu items, configure opening hours/open status, and view revenue analytics.
- **Administration Application (`/admin`)**:
  - Global KPI overview, order approval/rejection queue (`pending` → `approved` / `rejected`), manual courier dispatch, customer/courier/store management, payouts & commissions, support ticket inbox, and platform settings.
- **Security & Session Isolation**:
  - Sessions are stored in signed `HttpOnly` cookies (`koulni_session`) with CSRF header/origin checks on mutations, strict portal-role checks on login (`403` on mismatch), and backend RBAC middleware (`requireRole`) on every protected endpoint.

---

## Prerequisites

Ensure the following tools are installed on your machine before starting:

- **Node.js**: `v18.0.0` or higher (tested and verified on **Node.js `v22.23.5`**)
- **npm**: `v9.0.0` or higher (bundled with Node.js; verified on **npm `10.9.9`**)
- **Git** (optional, if cloning from a repository)

Verify your installed versions:

```bash
node -v
npm -v
```

---

## Installation

Follow these steps from scratch to set up the application locally:

1. **Navigate to the project root** (or clone the repository first):

   ```bash
   cd /path/to/koulni
   ```

2. **Install all npm dependencies** (see [Dependencies](#dependencies) for details):

   ```bash
   npm install
   ```

3. **Create your environment file (optional for local development)**:

   ```bash
   cp .env.example .env
   ```

4. **Start the application in development mode**:

   ```bash
   npm run dev
   ```

   On first boot, `server.ts` automatically creates `data/koulni_db.json` and populates demo stores, categories, menus, users, sample orders, payouts, and support tickets. No external database setup is required.

---

## Environment Configuration

The project includes an `.env.example` template at the repository root:

```env
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

### Runtime Environment Variables Used by the Server

You do **not** need to configure any secrets or external services to run Koulni locally. The Express server (`server.ts`) and Vite configuration (`vite.config.ts`) recognize the following optional variables:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port the Express server binds to (can also be passed via `--port 3000`). If `PORT` matches `NGINX_PORT`, the server automatically falls back to `DEFAULT_APP_PORT` or `3000`. |
| `HOST` | `0.0.0.0` | Network interface to bind to (can also be passed via `--host`). |
| `DEFAULT_APP_PORT` | `3000` | Fallback port used when `PORT` is unset or collides with `NGINX_PORT`. |
| `NODE_ENV` | `development` | Set to `production` to serve pre-built static assets from `dist/` instead of Vite dev middleware. |
| `DISABLE_HMR` | `true` (dev default) | When `true`, disables Vite file watching and client HMR WebSockets (prevents WebSocket errors behind HTTPS proxies). |

---

## Dependencies

All frontend and backend packages are managed in `package.json`:

- **Core Runtime**: `react` (`^19.0.1`), `react-dom` (`^19.0.1`), `express` (`^4.21.2`), `lucide-react` (`^0.546.0`), `motion` (`^12.23.24`), `dotenv` (`^17.2.3`), `@google/genai` (`^2.4.0`)
- **Tooling & Styling (`devDependencies` + Vite)**: `vite` (`^8.3.0`), `@vitejs/plugin-react` (`^6.1.1`), `@tailwindcss/vite` (`^4.3.3`), `tailwindcss` (`^4.3.3`), `autoprefixer` (`^10.4.21`), `tsx` (`^4.21.0`), `typescript` (`^7.0.2`), `esbuild` (`^0.25.0`), `@types/node`, `@types/react`, `@types/react-dom`, `@types/express`

Install everything with:

```bash
npm install
```

*(Note: `data/koulni_db.json` acts as the built-in transactional database via Node's native `fs` and `crypto` modules, so no extra database client or Docker container is needed.)*

---

## Running the Application

### Start Locally (Development)

```bash
npm run dev
```

This runs `tsx server.ts`, starting both the Express API server and Vite frontend middleware on **`http://localhost:3000`**.

To specify a custom port or host:

```bash
npm run dev -- --port 3001 --host 127.0.0.1
```

### Portal Entry URLs

Once running, open any of the four independent portals directly in your browser:

- **Customer Storefront**: `http://localhost:3000/customer` (Login: `http://localhost:3000/customer/login`)
- **Courier Portal**: `http://localhost:3000/courier/login`
- **Restaurant / Store Portal**: `http://localhost:3000/restaurant/login`
- **Administration Portal**: `http://localhost:3000/admin/login`

### Available npm Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express backend + Vite dev server on port `3000` (`tsx server.ts`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Compiles the production frontend bundle into `dist/` (`vite build`) |
| `npm run preview` | Serves the static `dist/` frontend bundle via Vite preview (frontend only, without `/api/*` backend routes) |
| `npm run clean` | Removes `dist/` and `server.js` build artifacts |

### Demo Accounts

Use these pre-seeded accounts on each portal's corresponding login page:

| Portal | Role | Name | Phone | Password |
| --- | --- | --- | --- | --- |
| `/customer/login` | **Customer** | Mohamed Salah Ben Amara | `98123456` | `123456` |
| `/courier/login` | **Courier 1** | Anouar Trabelsi | `21000111` | `123456` |
| `/courier/login` | **Courier 2** | Houssem Khelifi | `21000222` | `123456` |
| `/courier/login` | **Courier 3** | Wael Ferjani | `21000333` | `123456` |
| `/restaurant/login` | **Restaurant 1** | Fast Food Ben Khalifa | `20111222` | `123456` |
| `/restaurant/login` | **Restaurant 2** | Pizzeria Ennour | `22333444` | `123456` |
| `/restaurant/login` | **Restaurant 3** | Kafteji El Baraka | `98555666` | `123456` |
| `/restaurant/login` | **Restaurant 4** | Snack El Andalous | `54123789` | `123456` |
| `/restaurant/login` | **Restaurant 5** | Cafe & Jus El Waha | `29888999` | `123456` |
| `/restaurant/login` | **Grocery Store** | Magasin & Epicerie Ennour | `26111222` | `123456` |
| `/admin/login` | **Admin** | Koulni Administration | `99000111` | `admin123` |

---

## Build Instructions

To verify types and build the application for production:

1. **Run TypeScript validation**:

   ```bash
   npm run lint
   ```

2. **Build the production frontend bundle** (outputs to `dist/`):

   ```bash
   npm run build
   ```

3. **Run the full-stack server in production mode** (serves both `/api/*` routes and static `dist/` assets on port `3000`):

   ```bash
   NODE_ENV=production npx tsx server.ts
   ```

---

## Project Structure

```text
.
├── data/
│   └── koulni_db.json               # Auto-generated atomic JSON database
├── src/
│   ├── apps/
│   │   ├── admin/                   # AdminLoginPage.tsx, AdminApp.tsx
│   │   ├── courier/                 # CourierLoginPage.tsx, CourierApp.tsx, DeliveryRouteMap.tsx
│   │   ├── customer/                # CustomerLoginPage.tsx, CustomerApp.tsx
│   │   └── restaurant/              # RestaurantLoginPage.tsx, RestaurantApp.tsx
│   ├── components/                  # Shared UI components (CartDrawer, DishCard, OrderTrackingModal, etc.)
│   ├── data/                        # Bir Ali Ben Khalifa neighborhoods & coordinates
│   ├── i18n/                        # Bilingual Arabic/French translations & context
│   ├── types/                       # Shared TypeScript interfaces
│   ├── utils/                       # SPA router & notification sound helpers
│   ├── api.ts                       # Cookie-authenticated API client
│   ├── App.tsx                      # Root SPA router & strict role URL guard
│   ├── index.css                    # Tailwind CSS v4 entry
│   └── main.tsx                     # React 19 mount point
├── .env.example                     # Sample environment variables
├── index.html                       # HTML entry point & Google Fonts
├── package.json                     # Dependencies & npm scripts
├── server.ts                        # Express backend, RBAC, workflows & Vite middleware
├── tsconfig.json                    # TypeScript configuration
└── vite.config.ts                   # Vite 8 + React + Tailwind v4 configuration
```

---

## API Endpoints Overview

### Health, Settings & Authentication
- `GET /api/health` & `GET /api/settings` — Health check and public platform settings
- `POST /api/auth/register` — Register a new customer or courier account (`customer` / `delivery`)
- `POST /api/auth/login` — Portal-verified login (`portal: 'customer' | 'courier' | 'restaurant' | 'admin'`), sets `HttpOnly` cookie
- `POST /api/auth/logout` — Clear session cookie and revoke token
- `GET /api/auth/me` & `PATCH /api/auth/profile` — Fetch or update authenticated user profile

### Customer & Catalog
- `GET /api/categories`, `GET /api/restaurants`, `GET /api/restaurants/:id`, `GET /api/menu-items` — Store & menu catalog
- `GET / POST /api/customer/addresses`, `PATCH / DELETE /api/customer/addresses/:id` — Manage saved delivery addresses
- `GET / POST /api/customer/support` — View and submit customer support tickets
- `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders/:id` — Place orders (`adminApprovalStatus: "pending"`) and track status

### Restaurant Portal (`role: 'restaurant'`)
- `GET /api/restaurant-portal/me` — Store profile, menu items, and sales analytics
- `GET /api/restaurant-portal/orders` — Admin-approved orders for the owner's store (customer PII masked)
- `PATCH /api/orders/:id/status` — Accept, prepare, or cancel approved orders
- `PATCH /api/restaurant-portal/settings` — Update opening hours and open/closed toggle
- `POST /api/restaurant-portal/menu-items`, `PATCH / DELETE /api/restaurant-portal/menu-items/:id` — Menu item CRUD

### Courier Portal (`role: 'delivery'`)
- `GET /api/courier/overview` — Delivery metrics, earnings, and payout records
- `GET /api/delivery-portal/orders` — Approved available orders + deliveries assigned exclusively to this courier
- `POST /api/delivery-portal/orders/:id/pickup` — Atomically claim a delivery (`waiting_for_driver` → `accepted_by_driver`)
- `PATCH /api/delivery-portal/orders/:id/workflow` — Advance sequentially (`accepted_by_driver` → `picked_up` → `on_the_way` → `delivered`)
- `POST /api/delivery-portal/orders/:id/deliver` — Confirm delivery completion & cash collection
- `PATCH /api/delivery-portal/status` — Update availability (`available` | `busy` | `offline`)

### Administration & Notifications
- `GET /api/admin/overview` — Global users, orders, stores, payouts, support tickets, and stats
- `POST /api/admin/orders/:id/{approve,reject,assign-courier}` — Order approval, rejection, and courier dispatch
- `POST / PATCH /api/admin/restaurants`, `PATCH /api/admin/users/:id/{role,status}` — Manage stores and users
- `POST /api/admin/payouts`, `PATCH /api/admin/support/:id`, `PATCH /api/admin/settings`, `POST /api/admin/seed-reset` — Finance, support replies, settings, and demo reset
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all`, `DELETE /api/notifications/:id`, `POST /api/notifications/test` — Real-time notification management

---

## Troubleshooting

### 1. Port `3000` is already in use (`EADDRINUSE`)
Another process is listening on port `3000`. Run on a different port or free port `3000`:

```bash
PORT=3001 npm run dev
```

Or locate and stop the existing process on Linux/macOS:

```bash
lsof -i :3000
kill -9 <PID>
```

### 2. Cross-portal login error (`403 Forbidden`)
Each login page only accepts accounts belonging to its role (for example, a customer phone number cannot sign in at `/admin/login` or `/courier/login`). Check the [Demo Accounts](#demo-accounts) table to match the right phone number to the right `/login` route.

### 3. New orders do not show up in Restaurant or Courier dashboards
By design, newly placed customer orders start with `adminApprovalStatus: "pending"`. Sign in at `/admin/login`, open **Order Approvals**, and approve the order so it is released to the store and delivery couriers.

### 4. Dependency or TypeScript build errors
If dependencies are corrupted or out of sync after switching Node versions, clean and reinstall:

```bash
rm -rf node_modules
npm install
npm run lint
```

### 5. Resetting demo data
If you want to restore the initial seeded stores, menus, accounts, and sample orders:
- Either sign in as Admin (`/admin/login`) and use the **Reset Demo Data** action (`POST /api/admin/seed-reset`), or
- Stop the server and remove the local JSON database file:

```bash
rm -f data/koulni_db.json
npm run dev
```

### 6. Vite HMR WebSocket errors behind HTTPS proxies
If you run Vite behind an HTTPS reverse proxy without WebSocket forwarding, keep `DISABLE_HMR=true` (enabled by default in `server.ts` during development) so the client does not attempt WebSocket HMR connections.

## Supabase (base de données persistante)

1. Supabase > **SQL Editor** > New query : collez et exécutez `supabase/schema.sql` (crée les tables, RLS activé).
2. `cp .env.example .env` puis renseignez `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API Keys > *Secret key*). Cette clé reste côté serveur uniquement.
3. `npm install && npm run dev` : au premier démarrage, `data/koulni_db.json` (ou les données de démo) est importé dans Supabase. `GET /api/health` affiche `"storage": "supabase"`.

Sans `SUPABASE_SERVICE_ROLE_KEY`, l'app continue d'utiliser le fichier local `data/koulni_db.json`.
Le front (`src/lib/supabase.ts`) n'utilise que la clé publique ; les tables sont inaccessibles avec cette clé (RLS sans policy).
