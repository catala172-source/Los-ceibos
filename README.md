# Los Ceibos Exchange

Two-way booking platform for Los Ceibos Orlando Sucursal and the 5-day Los Ceibos experience in Tarija, Bolivia.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Switch **Guest** and **Host** from the top bar. Use **EN / ES** for the guest language. No sign-in is required.

## What is included

- Orlando room booking with availability, pricing, and a confirmation code
- Time-bound smart-lock PINs, optional face check-in, and an access audit log
- Checkout-triggered cleaning dispatch with simulated SMS and WhatsApp
- Bolivia 5-day tour requests at about $5,000 per guest, excluding flights
- Explore Bolivia editorial hub
- Bilingual concierge widget
- Host calendar, reservations, pricing, upgrades, growth, and partner tracking
- Guest CRM with stay history, lifetime value, and VIP notes
- Overflow routing to Los Ceibos Tarija or authorized network homes
- Partner / List your home applications and authorized host approval
- Module registry for guest and host navigation
- Booking automation runs from CRM and PIN through cleaning and a continuous post-stay marketing loop

Local data lives in `.pglite/`. Published hosting uses the app Postgres database.
