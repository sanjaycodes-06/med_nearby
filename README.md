# MedNearby

A full-stack demo for searching medicine availability at nearby pharmacies.
The frontend is React + Vite; the API is Django REST Framework with SQLite.

## Requirements

- Python 3.10+
- Node.js 20.19+ or 22.12+

## Run the combined app

Build the React frontend, then start Django. From the project root:

```powershell
cd frontend
npm install
npm run build
cd ..\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver
```

Open `http://127.0.0.1:8000/`. Django serves the frontend and API on the same
origin; the API is available under `http://127.0.0.1:8000/api/`. Rebuild the
frontend with `npm run build` after changing frontend code.

## Frontend development mode

For Vite hot reload, keep Django running in one terminal and start Vite in a
second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`).
Vite proxies API requests to Django at `http://127.0.0.1:8000`.

## Backend only

From the project root:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/api/`.

## API

- `GET /api/health/` — API health check.
- `GET /api/medicines/?q=para` — medicine suggestions that have stock.
- `GET /api/pharmacies/?medicine=paracetamol` — pharmacies with matching stock.
- `GET /api/pharmacies/?medicine=paracetamol&lat=37.77&lng=-122.42&radius_km=10`
  — nearby matching pharmacies, sorted by distance.

Coordinates must be supplied together. The maximum search radius is 100 km.
The included pharmacy locations and stock are sample data; the seed command can
be run again safely to refresh it.

This is a demo, not a medical service. Stock may change and should be confirmed
with the pharmacy before traveling. Do not use the sample inventory as live
medical or dispensing information.
