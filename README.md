# 🛡️ SentinelLens — Enterprise AI Intelligence & Data Leak Prevention

> **TechEx Intelligent Enterprise Solutions Hackathon**
> **Track 1: Agent Security & AI Governance** | **Track 2: AI Agents with Google AI Studio (Gemini)**

## 🧠 The Problem

Enterprises are deploying AI tools (ChatGPT, Copilot, etc.) across teams — but **no one is watching what employees send**. Every day, sensitive data leaks out:
- Client names and financial figures sent to public AI systems
- AWS credentials pasted into chatbots
- Confidential M&A details shared with external models
- HR and legal data violating GDPR/HIPAA

Traditional DLP tools use dumb regex patterns. **They miss context.**

## 💡 The Solution: SentinelLens

A **Gemini-powered multi-agent platform** that acts as an intelligent proxy for all enterprise AI usage:

1. **🔍 Prompt Interceptor** — Employees submit prompts; Gemini semantically understands context, detects PII/IP/credentials, scores risk (0-100), and decides: ALLOW / SANITIZE / BLOCK / ESCALATE
2. **📊 Intelligence Dashboard** — Real-time analytics: risk distribution, action patterns, department activity
3. **📚 Knowledge Gap Engine** — Converts AI usage patterns into training insights ("23 people asked about GDPR compliance → schedule training")
4. **⚙️ Policy Studio** — Write security policies in plain English; Gemini converts them to structured YAML rules
5. **📋 Audit Trail** — Full compliance-ready log of every interception, entity detected, and action taken

## 🏗️ Architecture

```
Employee Browser → SentinelLens Frontend (React + Vite)
                        ↓ /api/intercept
                  Backend (Express.js)
                        ↓ Gemini 2.5 Flash Lite API
                  AI Analysis Engine
                        ↓ SSE Stream
                  Real-time Dashboard
```

## 🚀 Quick Start

### 1. Get a Gemini API Key
- Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
- Create a free API key

### 2. Configure Backend
```bash
# Edit d:\idk\backend\.env
GEMINI_API_KEY=your_actual_key_here
PORT=4000
```

### 3. Start Backend
```bash
cd backend
npm install
node server.js
# ✓ Running on http://localhost:4000
```

### 4. Start Frontend
```bash
cd frontend
npm install
npm run dev
# ✓ Running on http://localhost:5173
```

### 5. Open App
Navigate to **http://localhost:5173**

## 🎬 Demo Flow

1. **Interceptor Tab** → Click "Demo 1" → Click "Analyze with Gemini"
2. Watch Gemini detect: Client name (PII), $5M figure (FINANCIAL), contract context (IP)
3. See sanitized prompt, risk score, recommended action
4. **Dashboard Tab** → See real-time analytics populate
5. **Policy Studio** → Type "Block prompts with AWS credentials" → Get YAML rule
6. **Audit Log** → Full compliance trail

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, Recharts, Lucide Icons |
| Backend | Node.js, Express 4 |
| AI Engine | **Google Gemini 2.5 Flash Lite** |
| Real-time | Server-Sent Events (SSE) |
| Styling | Pure CSS with glassmorphism |

## 🏆 Hackathon Tracks

- **Track 1 (Veea - Agent Security & AI Governance):** SentinelLens is a purpose-built AI governance agent — it intercepts, classifies, sanitizes, and audits all enterprise AI usage
- **Track 2 (Google AI Studio - Gemini):** Gemini 2.5 Flash Lite is the core intelligence engine powering semantic understanding, entity detection, policy generation, and knowledge gap analysis

## 📁 Project Structure

```
sentinellens/
├── backend/
│   ├── server.js          # Express API + Gemini integration
│   ├── package.json
│   └── .env               # ← Put your Gemini API key here
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Main React app (4 tabs)
│   │   └── index.css      # Design system
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 💰 Business Value

- **$4.5B** Data Loss Prevention market
- **60%** of enterprises report employees sharing sensitive data with AI tools (IBM Security 2024)
- **GDPR violations** average €20M or 4% of annual revenue
- SentinelLens prevents breaches AND generates organizational intelligence from the same signal

## 👨‍💻 Built With

- Google Gemini 2.5 Flash Lite API
- React + Vite
- Express.js
- SSE for real-time streaming
- Recharts for analytics visualization
