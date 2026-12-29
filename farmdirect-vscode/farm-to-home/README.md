# FarmDirect — Direct Farm-to-Home Marketplace

Full-stack Node.js (`node:http` + `node:sqlite`) responsive web app and PWA connecting Indian farmers directly with customers.

## Features
- **Farmer & Customer Entry Portal** with mixed fresh vegetables & fruits background
- **Per-Role Email Authentication** (`scrypt` + `HttpOnly` cookies; same email can access both Farmer & Customer portals while blocking duplicate same-role sign-ups)
- **All-India State & District GPS Selector** (36 States/UTs, 768 districts, interactive India map, auto-GPS, outside-India service check)
- **23 Indian Languages** (`English` + all 22 Scheduled Languages of India)
- **Nearby Farm Discovery & Storefronts** with Haversine distance filtering and Farmer–Customer handshake banner
- **Real-Time Direct Chat** via Server-Sent Events (SSE)
- **Basket, Pickup/Delivery Scheduling & Test Checkout** (UPI, Card, COD)
- **Farmer Dashboard** with inline price/stock editing, produce CRUD, and order fulfillment

## Open & Run in VS Code
1. Open VS Code → **File → Open Folder...** → select `farm-to-home`.
2. Open Terminal in VS Code (`Ctrl + \``) and run:
   ```powershell
   npm start
   ```
   *(Or press **F5** using the included `.vscode/launch.json`.)*
3. Open **http://127.0.0.1:3000** on your PC (or the printed `Mobile / LAN URL` on a phone connected to the same Wi-Fi).

## Run Automated Tests
```powershell
npm test
```

## Deploy Publicly (Render)
1. Upload this folder (excluding `data/`) to a GitHub repository.
2. Connect the repository on **render.com** as a **Web Service** (uses the included `render.yaml`, Node `24`, `node server.js`).
