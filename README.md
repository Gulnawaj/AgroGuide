# AgroGuide 🌱

AgroGuide is an intelligent, full-stack agricultural decision support and advisory platform tailored for farmers and agronomists. Combining modern web technologies with hybrid local and cloud AI models, AgroGuide delivers actionable agronomic insights, real-time market trends, vision-based disease diagnostics, and hyperlocal weather forecasting.

---

## Architecture Overview

AgroGuide is designed with a decoupled client-server architecture:

```
                  ┌────────────────────────────────────────┐
                  │         React SPA (Client)             │
                  │   Vite + Tailwind CSS + Lucide Icons   │
                  │              (Port 5173)               │
                  └───────────────────┬────────────────────┘
                                      │ HTTP / REST
                                      ▼
                  ┌────────────────────────────────────────┐
                  │          Express API (Server)          │
                  │      Node.js ES Modules + Prisma       │
                  │              (Port 3001)               │
                  └──────┬────────────┬────────────┬───────┘
                         │            │            │
         ┌───────────────┘            │            └────────────────┐
         ▼                            ▼                             ▼
┌──────────────────┐        ┌──────────────────┐          ┌──────────────────┐
│   Supabase       │        │  Local AI        │          │  Cloud & External│
│   PostgreSQL     │        │  Ollama Engine   │          │  Services        │
│   (Prisma ORM)   │        │  (qwen2.5:1.5b)  │          │  - Google Gemini │
│   Pooled/Direct  │        │  (Port 11434)    │          │  - Data.gov.in   │
└──────────────────┘        └──────────────────┘          │  - OpenWeather   │
                                                          └──────────────────┘
```

- **Frontend (Client)**: Single Page Application (SPA) built with React 18, Vite, Tailwind CSS, Lucide React icons, Recharts for data visualizations, and Zustand for state management.
- **Backend (Server)**: Express.js REST API with Prisma ORM connecting to PostgreSQL, Multer for file/image uploads, and custom service layers for AI inference and external data integration.
- **Database (Supabase PostgreSQL)**: Cloud PostgreSQL hosted on Supabase, leveraging connection pooling (`DATABASE_URL` via PgBouncer on port 6543) and direct connection (`DIRECT_URL` on port 5432) for Prisma schema migrations.
- **Hybrid AI Engine**:
  - **Ollama (`qwen2.5:1.5b`)**: Local low-latency language model for prompt farming advisory, general queries, and offline-capable conversational AI.
  - **Google Gemini**: Multimodal cloud vision and reasoning model utilized for complex crop scan diagnostics and image-based disease analysis.
- **External Data Providers**:
  - **Data.gov.in & CEDA**: Real-time Mandi market commodity rates across Indian agricultural markets.
  - **OpenWeather API**: Hyperlocal meteorological data, precipitation forecasts, and weather advisories.

---

## Features

- **🔐 Auth**: Secure user authentication, role-based profiles, and farm onboarding backed by Supabase.
- **📊 Dashboard**: Centralized farm operations hub showing active crop cycles, recent health alerts, financial indicators, and rapid actions.
- **🔍 CropScan**: AI-driven crop pathology scanner. Upload or capture photos of affected leaves/stems to receive instant disease identification, severity ratings, and treatment recommendations.
- **🤖 Ask AI**: Multilingual conversational farm advisor utilizing Ollama (`qwen2.5:1.5b`) and Gemini for personalized crop planning, fertilizer schedules, and pest control.
- **⛅ Weather**: Hyperlocal forecasts, rainfall probabilities, humidity metrics, and timely advisories for sowing, irrigation, and pesticide spraying.
- **🌾 Mandi Prices**: Live commodity rates from APMC mandis via Data.gov.in and CEDA APIs, offering price comparison and trend monitoring.

> **Note**: Land, production, and profitability figures are illustrative sample data.

---

## Prerequisites

Before starting the setup, ensure your system meets the following requirements:

1. **Node.js**: Version 18.0.0 or higher ([Download Node.js](https://nodejs.org/))
2. **Ollama**: Installed and operational ([Download Ollama](https://ollama.ai/))
3. **Python**: Required for Prisma engine toolchain dependencies
4. **Git**: Installed for repository management

---

## Setup Steps

Follow these step-by-step instructions to set up and run AgroGuide locally:

### 1. Clone the repository
```bash
git clone https://github.com/your-username/AgroGuide.git
cd AgroGuide
```

### 2. Pull the Ollama local AI model
Ensure Ollama is installed, then pull the lightweight `qwen2.5:1.5b` model:
```bash
ollama pull qwen2.5:1.5b
```

### 3. Configure Supabase PostgreSQL
1. Create a free project at [supabase.com](https://supabase.com/).
2. Navigate to **Project Settings** -> **Database**.
3. Under **Connection String**:
   - Copy the **Transaction / Session Pooled** connection string (port 6543) and assign it to `DATABASE_URL` in `server/.env`.
   - Copy the **Direct** connection string (port 5432) and assign it to `DIRECT_URL` in `server/.env`.

### 4. Configure Environment Variables
Copy `.env.example` to `.env` in both `server/` and `client/` directories and fill in the required keys:

```bash
# Server configuration
cp server/.env.example server/.env

# Client configuration
cp client/.env.example client/.env
```

Edit `server/.env` with your Supabase credentials, Gemini API key, OpenWeather key, and Mandi API keys.

### 5. Install server dependencies, run migrations, and seed the database
```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
cd ..
```

### 6. Install client dependencies
```bash
cd client
npm install
cd ..
```

### 7. Start the Ollama server
Ensure the Ollama daemon is running in a terminal:
```bash
ollama serve
```

### 8. Start the backend API server
In a new terminal window:
```bash
cd server
npm run dev
```
The server will start on `http://localhost:3001`.

### 9. Start the frontend client
In another terminal window:
```bash
cd client
npm run dev
```
The client development server will start on `http://localhost:5173`. Open this URL in your browser to access AgroGuide.

---

## Project Structure

```
AgroGuide/
├── client/                     # React Vite frontend application
│   ├── public/                 # Static assets
│   ├── src/                    # UI components, pages, stores, hooks
│   ├── index.html              # Vite entry HTML
│   ├── package.json            # Client dependencies and scripts
│   ├── postcss.config.js       # PostCSS plugins
│   ├── tailwind.config.js      # Tailwind CSS configuration with agri theme
│   ├── vite.config.js          # Vite build and proxy config
│   └── .env.example            # Sample client environment variables
├── server/                     # Express REST backend
│   ├── prisma/                 # Prisma schema and seed script
│   ├── src/                    # API routes, controllers, middleware, AI services
│   ├── package.json            # Server dependencies and scripts
│   └── .env.example            # Sample server environment variables
├── .gitignore                  # Git ignore rules
└── README.md                   # Project documentation
```

---

## License

This project is licensed under the MIT License.
