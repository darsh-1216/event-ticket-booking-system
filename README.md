# Event Ticket Booking System

Initial MERN stack project setup for the **Event Ticket Booking System**.

## Technology Stack

- **MongoDB** & **Mongoose** — Database & ODM
- **Express.js** — Backend web framework
- **React.js (Vite)** — Frontend library & build tool
- **Node.js** — JavaScript runtime (ES6+ modules)
- **Tailwind CSS** — Utility-first CSS framework (via `@tailwindcss/vite`)

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v18+ recommended)
- npm
- MongoDB (local instance or MongoDB Atlas connection string)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your MongoDB connection string and desired port, then start the development server:

```bash
npm run dev
```

The backend runs on `http://localhost:5000` by default and exposes a health check endpoint at `GET /api/health`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend development server runs on `http://localhost:5173` by default.

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Start the Express server in watch mode (`node --watch src/server.js`)
- `npm start` — Start the Express server (`node src/server.js`)

### Frontend (`frontend/`)
- `npm run dev` — Start the Vite development server
- `npm run build` — Build the frontend for production
- `npm run preview` — Preview the production build locally

