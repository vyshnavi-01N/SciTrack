# SciTrack — Smart Food Inventory Tracker

SciTrack is a full-stack food inventory web app built with **React (Vite)** and **FastAPI** that helps track expiry dates, scan retail barcodes over HTTPS on mobile, and secure access with JWT authentication.

## Features
- **Mobile Barcode Scanning:** Uses `react-zxing` over HTTPS to scan EAN barcodes and auto-fill product details.
- **Visual Feedback:** 2-second green border flash on successful barcode scan.
- **JWT Authentication:** Protected FastAPI endpoints with session-based in-memory login.
- **Expiry Tracking:** Dashboard KPIs for Total, Expired, Expiring Soon, and Fresh items.

## Tech Stack
- **Frontend:** React, Vite, `react-zxing`, `vite-plugin-basic-ssl`
- **Backend:** FastAPI, SQLite, PyJWT

## How to Run
### Backend
```bash
cd foodtrack_backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
