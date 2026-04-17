# GigShield

> **AI-Powered Parametric Income Insurance for India's Gig Economy**

GigShield provides automated weekly income protection for food delivery partners (Zomato/Swiggy). Coverage is **income loss only**. Payouts are **auto-triggered** based on external disruption signals — no manual claim filing.

---

## 🧱 Tech Stack

| Layer     | Technology                            |
|-----------|---------------------------------------|
| Frontend  | React + Vite + Tailwind CSS + Redux   |
| Backend   | Node.js + Express.js                  |
| Database  | MongoDB (Mongoose)                    |
| Auth      | JWT + bcryptjs                        |
| Scheduler | node-cron                             |
| Payments  | Razorpay                              |
| Alerts    | Twilio SMS                            |

---

## 💰 Pricing Tiers (Weekly)

| Tier     | Premium | Income Cap |
|----------|---------|------------|
| Basic    | ₹29/wk  | ₹500       |
| Standard | ₹49/wk  | ₹1,000     |
| Premium  | ₹79/wk  | ₹1,800     |

---

## ⚡ Parametric Triggers

| Trigger           | Condition               |
|-------------------|-------------------------|
| Heavy Rain        | ≥ 20 mm/hr              |
| Heat Wave         | ≥ 43°C                  |
| Flood             | IMD Red Alert           |
| Hazardous AQI     | ≥ 400                   |
| Curfew            | Admin-declared          |
| Platform Outage   | > 80% order drop        |

---

## 🛡️ Fraud Engine

Multi-signal scoring: **GPS (30%) + Behavior (30%) + Device (20%) + Network (20%)**

Workers with score > 0.66 are flagged HIGH and payouts are auto-blocked pending review.

---

## 🚀 Setup

### Prerequisites
- Node.js ≥ 18
- MongoDB (local or Atlas)

### Server
```bash
cd server
cp .env.example .env   # Fill in your secrets
npm install
npm start
```

### Client
```bash
cd client
npm install
npm run dev
```

The app runs at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api
- **Health Check**: http://localhost:5000/health

---

## 📁 Project Structure

```
gigshield/
├── server/
│   ├── config/         # DB connection
│   ├── controllers/    # Route handlers
│   ├── models/         # Mongoose schemas
│   ├── routes/         # Express routers
│   ├── middleware/     # Auth, rate limit, fraud signal
│   ├── services/       # Weather, AQI, payout, fraud, SMS
│   ├── jobs/           # Disruption monitor cron
│   ├── utils/          # Constants, geo, score utils
│   └── index.js
└── client/
    └── src/
        ├── api/        # Axios API calls
        ├── components/ # Shared UI
        ├── pages/      # Worker + Admin pages
        ├── redux/      # Store + slices
        ├── hooks/      # useAuth, useFraudScore
        └── utils/      # Formatters, constants
```
/////////////////////////////////////////////////////////////////////////////////
## Contributor
- Abhay Raj Rathi
////////////////////////////////////////////////////////////////////////////////