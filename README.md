# SetuPay v2 — Multi-Merchant Direct-to-UPI Payment Gateway

Built from scratch following the **UPI Gateway Project Development Plan v2 (Multi-Merchant Edition)**:
- **Zero Fund-Holding Guardrails (TSP Model)**: Customers pay straight into each merchant’s own verified UPI account.
- **Hybrid SQL + Firebase Firestore Architecture**: Clean repository abstraction (`server/repositories/interfaces.js`) with a working Hybrid local store and a full Cloud Firestore adapter blueprint (`firestoreAdapter.js`, `firestore.rules`, `firestore.indexes.json`).
- **Premium Design System (Tailwind CSS 4)**: Emerald-Teal brand palette, light & dark modes, subtle 3D elevation cards, custom 3D isometric hero SVG, and crisp stroke SVG icons.

## Demo Credentials
- **Merchant:** `merchant@setupay.in` / `Merchant@12345`
- **Admin Ops:** `admin@setupay.in` / `Admin@12345`
- **Sandbox API Key:** `sp_test_demo_kaveri_1a2b3c4d5e6f7a8b9c0d`

## Run Locally
```bash
npm install
npm run dev
```
- UI: `http://localhost:5173`
- API: `http://localhost:4000`
- Dry-run Firestore migration check: `npm run migrate:firestore -- --dry-run`

## License
MIT License (see `LICENSE`).
