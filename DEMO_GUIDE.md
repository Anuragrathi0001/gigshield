# GigShield Demo Guide

Welcome to the GigShield testing guide! This document outlines step-by-step instructions to fully test the GigShield parametric insurance platform, covering both the Worker Portal and the Admin Dashboard.

## Prerequisites

1. MongoDB is running locally or remotely, and `MONGO_URI` is correctly set in `server/.env`.
2. Both frontend and backend are running:
   - Terminal 1 (`/server`): `npm run dev` (Runs on `http://localhost:5000`)
   - Terminal 2 (`/client`): `npm run dev` (Runs on `http://localhost:5173`)
3. The database is seeded:
   - A zone exists (e.g., "Koramangala", default from seeding or UI).

---

## Part 1: Worker Onboarding & Purchase

### 1. Login & OTP Flow
1. Go to `http://localhost:5173`
2. You will be redirected to `/login`.
3. Enter a valid 10-digit Indian phone number (e.g., `9876543210`).
4. Click "Get OTP".
5. Wait ~2 seconds (simulated network delay). An alert/toast should say "OTP Sent". 
   - *Look at your Backend Terminal to see the mock OTP logging (e.g., `[SMS MOCK] Sending OTP 123456...`).*
6. Enter the OTP shown in the terminal.
7. Click "Verify". Since this is a new number, you should be redirected to the **Onboarding Wizard**.

### 2. Onboarding Wizard
1. **Step 1: Personal Info**: Fill in your Name and City (e.g., "Rahul Sharma", "Bangalore").
2. **Step 2: Work Profile**: Select a Platform and your Primary Zone (ensure the seeded zone is selected).
3. **Step 3: Verification**: Enter a UPI ID (e.g., `rahul@upi`).
4. **Step 4: Plan Selection**: Select a tier (e.g., "Standard" or "Premium").
5. Click **"Confirm & Subscribe"**. You should be redirected to the **Worker Dashboard**.

---

## Part 2: The Worker Dashboard

1. **Active Coverage**: Notice the top card shows your current policy status, remaining days, and your selected Tier.
2. **Benefits Breakdown**: You'll see cards for "Weekly Goal", "Premium", and "Benefit Cap".
3. **Recent Payouts**: Currently empty.

*Explore the navigation menu at the bottom (Policies, Payouts, Profile).*

---

## Part 3: Simulating a Parametric Disruption

Normally, the backend cron job checks the OpenWeatherMap API every 5 minutes. For the demo, we use the manual Admin Simulator.

### 1. Access the Admin Dashboard
1. Open a new incognito window or log out of the current session.
2. Go to `/login` and enter the Admin phone number specified in your `server/.env` (default: `9999999999`).
   - Find the OTP in the backend terminal logs.
   - Enter the OTP. You will be redirected to the Admin Dashboard (`/admin/dashboard`).

### 2. Simulate Disruption
1. On the Admin Dashboard, click the **"Simulate Disruption"** button in the "Risk Panel".
2. In the modal:
   - Select the Zone (e.g., "Koramangala").
   - Select a Trigger Type (e.g., "heavy_rain").
3. Click **"Trigger Simulation"**.
   - A success toast will confirm. 
   - Note the dashboard KPI numbers update (Total Payouts, Loss Ratio).

---

## Part 4: Fraud Detection Queue

1. On the Admin panel, navigate to **Fraud Queue** (via the navigation bar or Dashboard link).
2. You should see a newly generated claim from the simulation.
   - The status is likely `under_review` because of high mock risk scores (due to lack of recent GPS tracking, which forces a >50 score).
3. Click **"Investigate"**.
4. Read the detailed signal breakdown:
   - **GPS Proximity**: Check distance from the trigger.
   - **App Uptime**: Active hours.
   - **Platform Check**: Simulated background API success.
   - **Historical Accuracy**: Previous claims ratio.
5. Click **"Approve Claim"** or **"Reject Claim"**.

---

## Part 5: Worker Payout Notification

1. Return to the browser tab where the Worker ("Rahul") is logged in.
2. Go to the **Payouts** tab (`/payouts`).
3. You should see the recent claim.
   - If approved by the admin, the status will show `paid` or `processing`.
   - Click to expand and view the breakdown (trigger type, payout amount, time of event).
4. Go to the **Dashboard**, the Recent Payouts section will also be updated.

---

## Wrapping Up

This concludes the fundamental flow of GigShield:
**Register -> Select Tier -> Parametric Trigger Occurs -> Fraud Check -> Payout.**

To test validations, try submitting invalid UPI IDs or phone numbers during registration!
