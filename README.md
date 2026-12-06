# Kerb: car sharing frontend

A web client for the [car sharing service API](https://github.com/b1gsal/car-sharing-app), a Spring Boot backend. Customers browse the fleet, pick a return date, pay through Stripe Checkout and manage their rentals and payments. Managers maintain the fleet, including car photos, see every rental and change user roles.

![Catalog](docs/screenshots/catalog.png)

## Features
- **Catalog:** filter by body type, brand, price and availability, and sort by price.
- **Car page and booking:** a spec sheet and a booking panel. The total is updated as you pick a return date, using the same formula as the server, and the panel explains why booking is blocked when you already have an active rental or an unpaid payment.
- **Payments:** a redirect to Stripe Checkout, success and cancel pages, renewal of expired sessions and late-return fines.
- **Account:** active and past rentals with Pay, Return and Pay fine actions, the payment history and profile editing.
- **Manager panel:**
  - **Fleet:** create, edit and delete cars. Deleting a car that's out on a rental shows the server's `409` message in the dialog.
  - **Car photos:** drag-and-drop upload with a preview and a progress bar.
  - **Rentals and roles:** all rentals with filters, and role changes by user ID.
- **States:** skeleton loaders, empty states, inline form errors mapped from the server's validation errors, and toasts.
- **Accessibility and layout:** keyboard and screen-reader friendly, respects reduced motion, and checked at desktop and mobile sizes.

## Screenshots
| Car page | Booking |
|---|---|
| ![Car page](docs/screenshots/car-page.png) | ![Booking panel with a return date picked](docs/screenshots/booking.png) |

| Manager panel |
|---|
| ![Manager fleet table](docs/screenshots/manager.png) |

## Stack
- **Framework:** Angular 22 with standalone components, signals, `rxResource` and zoneless change detection.
- **Styling:** Tailwind CSS v4. The design tokens are in `@theme`: a dark graphite palette with one amber accent.
- **HTTP:** HttpClient with functional interceptors. One attaches the JWT. The other turns the API's errors into one shape, signs you out on `401` and tells an expired session apart from a missing permission on `403`.
- **Routing:** functional guards for signed-in users, guests and managers. The user's roles are read from the JWT's `roles` claim.
- **Fonts:** Unbounded and Manrope, self-hosted with Fontsource.
- **Tests:** Vitest unit tests. Each page was also checked end to end with Playwright against the real backend.

The TypeScript models in `src/app/core/models` follow the backend DTOs field by field.

## Running it with the backend

### Requirements
- Node.js 22.22+, 24.15+ or 26+, as required by Angular 22
- Docker Desktop, for the backend and MySQL

### 1. Start the backend
```bash
git clone https://github.com/b1gsal/car-sharing-app.git
cd car-sharing-app
cp .env.sample .env
```
Fill in `.env`:
- **`JWT_SECRET`:** required. Generate one with `openssl rand -hex 64`.
- **`STRIPE_SECRET_KEY`:** a Stripe test key (`sk_test_...`) if you want to try payments.
- **`TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`:** for the backend's Telegram notifications.

The defaults already allow this frontend: `CORS_ALLOWED_ORIGINS=http://localhost:4200` and `PAYMENT_DOMAIN_URL=http://localhost:4200`, which is where Stripe sends you back to.

```bash
docker compose up -d --build
```
The API runs on `http://localhost:8080`. Docker Compose turns on the backend's `demo` data: eight cars and the demo accounts below.

### 2. Start the frontend
```bash
git clone https://github.com/b1gsal/car-sharing-frontend.git
cd car-sharing-frontend
npm install
npm start
```
Open `http://localhost:4200`. The API address is set in `src/environments/`.

### Other commands
```bash
npm test          # unit tests
npm run build     # production build in dist/
```

## Demo accounts
These are created by the backend's `demo` Liquibase context, which Docker Compose enables.

| Role | Email | Password |
|---|---|---|
| Manager | `demo.manager@example.com` | `manager123` |
| Customer | `demo.customer@example.com` | `customer123` |

You can also register a new customer account in the app.

**Stripe test card:** `4242 4242 4242 4242`, any future expiry date, any CVC. Payments only work with a Stripe **test** key in the backend's `.env`.

A role change takes effect the next time that user signs in, because roles are read from the JWT.

## Photo credits
The car photos in the screenshots were uploaded through the manager panel. They aren't stored in this repository. Their backgrounds were removed, and the edited versions are shared under the same licence as the originals.

- Tesla Model Y: photo by Dllu, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons ([file page](https://commons.wikimedia.org/wiki/File:Tesla_Model_Y_2025_at_Santana_Row_dllu_02.jpg)). Background removed.
- Mini Cooper S: photo by Damian B Oh, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons ([file page](https://commons.wikimedia.org/wiki/File:MINI_F66_Cooper_S_Favoured_3_Door_Midnight_Black_II_(5).jpg)). Background removed.
- Skoda Superb Combi: photo by Alexander-93, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons ([file page](https://commons.wikimedia.org/wiki/File:%C5%A0koda_Superb_IV_Combi_Automesse_Ludwigsburg_2024_IMG_1477.jpg)). Background removed.
- Porsche Taycan Cross Turismo: photo by Calreyn88, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons ([file page](https://commons.wikimedia.org/wiki/File:2022_Porsche_Taycan_Cross_Turismo.jpg)). Background removed.

Cars without an uploaded photo are shown with the app's own body-type silhouettes. The fonts are [Unbounded](https://fonts.google.com/specimen/Unbounded) and [Manrope](https://fonts.google.com/specimen/Manrope), both under the SIL Open Font License 1.1.

## Built with AI assistance
This frontend was built with AI assistance, using [Claude Code](https://claude.com/claude-code). This covers the design, the code, the tests and the end-to-end checks, done in reviewed stages. The backend's frontend-related changes are listed in [car-sharing-app#15](https://github.com/b1gsal/car-sharing-app/pull/15).

## Backend
API, data model and backend setup: **[b1gsal/car-sharing-app](https://github.com/b1gsal/car-sharing-app)**.
