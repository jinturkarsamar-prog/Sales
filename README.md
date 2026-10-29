# 🌟 Samar Sales Men PWA — "More Than Best"

A high-performance Progressive Web Application (PWA) tailored for **Samar Notebooks** to manage field sales representatives, track daily routes, auto-calculate Travel Allowance (TA) & Daily Allowance (DA), monitor performance, and compute monthly salaries.

---

## 🚀 How to Run the App

```bash
# 1. Install dependencies (already installed)
npm install

# 2. Run in development mode
npm run dev

# 3. Or run the production build (runs at http://localhost:3000)
npm run build
npm run start
```

---

## 🔑 Login Access PINs (Out of the Box)

The app uses **instant 4-digit PIN authentication** — simple for field sales representatives and fast for desktop management.

| Role | Name | PIN | HQ City | Base Salary | DA Rate |
|---|---|---|---|---|---|
| **Management / Admin** | Company Owner | `9999` | All | — | — |
| **Salesperson 1** | Raj Sharma | `1111` | Mumbai | ₹16,000 | ₹300/day |
| **Salesperson 2** | Amit Patel | `2222` | Pune | ₹15,000 | ₹280/day |
| **Salesperson 3** | Sunil Verma | `3333` | Nashik | ₹14,500 | ₹250/day |

*(You can add more salespeople or change any PIN, base salary, or DA rate anytime directly inside the Admin Dashboard under **Manage Salesmen**).*

---

## 📱 How to Use as a PWA on Any Device

### On Android Phone (Chrome):
1. Open the app URL in Google Chrome.
2. Tap the three dots (⋮) menu on the top right.
3. Tap **"Add to Home screen"** or **"Install App"**.
4. The Samar star icon will appear on your phone's home screen and open full-screen just like a native app!

### On iPhone (Safari):
1. Open the app URL in Safari.
2. Tap the **Share** button (box with an arrow pointing up at the bottom).
3. Scroll down and tap **"Add to Home Screen"**.
4. Tap **Add**. The Samar icon will be added to your iPhone home screen.

### On Windows & Mac (Desktop Dashboard):
1. Open the URL in Chrome, Edge, or Safari.
2. Click the **Install** icon in the address bar (or menu -> "Install Samar Sales").
3. The dashboard launches in its own dedicated, clean desktop window.

---

## 💼 Core Features Built According to Your PRD

### 🧑‍💼 1. Field Salesperson App (Mobile Optimized)
- **Today's Entry Screen**:
  - Auto-fills today's date (with date-picker for back-filling).
  - Attendance toggle: **Full Day (🟢)**, **Half Day (🟡)**, or **On Leave (🔴)**.
  - Route selector: Dropdown of pre-assigned routes with **Fixed TA amounts** or custom route input.
  - Town/Area automatically filled from route.
  - **Total Calls** (how many shops visited) with stepper.
  - **Productive Calls** (how many shops gave orders).
  - **Total Order Value** in ₹.
  - Real-time display of earned **TA** and **DA**.
  - One-tap submission with confirmation modal.
- **My History & Diary**:
  - Filterable log of past entries.
  - Month summary card: Total orders booked (₹), total shop visits, orders received, total allowances earned.
- **My Profile**:
  - View current base salary, daily DA rate, assigned HQ, and company contact.

### 🖥️ 2. Company Management Dashboard (Desktop / Tablet)
- **Today's Overview**:
  - Live KPI cards: Today's orders booked, total shop visits, conversion %, active field staff.
  - Live status cards for every salesperson showing where they are and their daily submission.
- **Performance Analytics**:
  - Custom date-range selector (e.g. 1st to 31st, last 7 days, or any custom range).
  - Conversion rate (% of shops giving orders).
  - Average daily order value.
  - **Value Multiplier (ROI)**: Compares total orders generated against total salary & allowance cost (e.g. 5.3x return) to clearly tell you whether a salesperson is generating value or costing money.
- **Salary Calculator**:
  - Automatic calculation according to your formula:
    $$\text{Net Payable} = (\text{Base Salary} - \text{Leave Deductions}) + \text{Total TA} + \text{Total DA}$$
  - Itemized salary slip generator with **Print / Save as PDF** support.
- **Sales Team Directory**:
  - Effortlessly click **"+ Add Salesperson"** to onboard new hires.
  - Configure Name, Phone, 4-digit PIN, HQ City, Base Salary, and individual DA rate.
  - Edit or remove any salesperson.
- **Route & Fixed TA Master**:
  - Add routes with preset fixed TA amounts (e.g., *Andheri → Goregaon → Malad = ₹350*).
- **System Settings**:
  - Change the Admin PIN and customize standard working days in the month (default 26 days).
