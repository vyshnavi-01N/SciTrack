# SciTrack — Smart Food Inventory Tracker

SciTrack is a full-stack food inventory web application built with **React (Vite)** and **FastAPI** that helps track expiry dates, scan retail barcodes over HTTPS on mobile, and secure access with session-based JWT authentication.

## Features
- **Mobile Barcode Scanning:** Uses `react-zxing` over HTTPS (`vite-plugin-basic-ssl`) to scan EAN barcodes and auto-fill product details.
- **Visual Feedback:** 2-second green border flash on successful barcode scan.
- **Session-Based JWT Authentication:** Protected FastAPI endpoints with in-memory JWT storage, requiring a fresh login on every session or page refresh.
- **Expiry Tracking Dashboard:** KPIs for Total Inventory, Already Expired, Expiring Soon (0–3 days), and Fresh Items, plus search and category filtering.

## Screenshots
![Login Screen](screenshots/login.png)
![Dashboard](screenshots/dashboard.png)
![Barcode Scanner](screenshots/scanner.png)

## Tech Stack
- **Frontend:** React, Vite, `react-zxing`, `vite-plugin-basic-ssl`
- **Backend:** FastAPI, SQLite, PyJWT

## Project Structure
```text
SciTrack/
├── foodtrack_backend/     # FastAPI + SQLite API & JWT Auth
├── foodtrack_frontend/    # React + Vite frontend with barcode scanner
├── screenshots/           # Frontend UI screenshots
├── .gitignore
└── README.md


How to Run Locally
1. Backend (FastAPI)
Bash
cd foodtrack_backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
API Base URL: http://127.0.0.1:8000

2. Frontend (React + Vite)
Bash
cd foodtrack_frontend
npm install
npm run dev
Desktop URL: https://localhost:5174

Mobile URL (same Wi-Fi): https://<YOUR-LOCAL-IP>:5174
