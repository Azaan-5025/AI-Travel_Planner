# Wayfarer AI — Complete Production Deployment Guide

A step-by-step, beginner-friendly guide to deploying **Wayfarer AI** publicly using **GitHub**, **Render** (FastAPI backend), and **Vercel** (React + Vite frontend).

---

## Architecture Overview

```
 ┌────────────────────────────────────────────────────────┐
 │                      USER BROWSER                      │
 └───────────────────────────┬────────────────────────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
┌─────────────────────────┐       ┌─────────────────────────┐
│     VERCEL (Frontend)   │       │     RENDER (Backend)    │
│  React 18 + Vite SPA    │       │     FastAPI + Uvicorn   │
│  HashRouter (#/...)     │──────▶│     Python 3.12         │
│  Static Global CDN      │ CORS  │     Health: /api/health │
└─────────────────────────┘       └───────────┬─────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     ▼                                                 ▼
        ┌─────────────────────────┐                       ┌─────────────────────────┐
        │    GOOGLE GEMINI API    │                       │     OPEN-METEO API      │
        │  gemini-3.5-flash-lite  │                       │  Live weather forecasts │
        │  LangChain Tool-Calling │                       │  16-day forecast window │
        └─────────────────────────┘                       └─────────────────────────┘
```

---

## Pre-Deployment Checklist

Before you push anything to GitHub:

* [x] **No secrets in code**: Verified that `GOOGLE_API_KEY` is never hardcoded.
* [x] **Gitignore configured**: Root `.gitignore` prevents `.env`, `backend/.env`, `node_modules/`, and `.venv/` from ever being tracked.
* [x] **Unit tests passing**: All 66 backend unit tests pass.
* [x] **Production build passing**: `npm --prefix frontend run build` completes with zero errors.

---

## Part 1 — Safe GitHub Repository Setup

### Step 1.1: Initialize Git and Check Staged Files

Open PowerShell in the project root directory (`AI-Travel_Planner`):

```powershell
# 1. Initialize git (if not already initialized)
git init

# 2. Stage files according to .gitignore
git add .

# 3. CRITICAL SAFETY CHECK — verify that no .env files are staged
git status
```

> [!IMPORTANT]
> Inspect the `git status` output carefully!
> - **ALLOWED**: `backend/.env.example`, `frontend/.env.example`
> - **FORBIDDEN**: `backend/.env`, `frontend/.env`, any file containing actual API keys.
> If you accidentally see `backend/.env`, run `git rm --cached backend/.env` immediately.

### Step 1.2: Make Your Initial Commit

```powershell
git commit -m "feat: complete Wayfarer AI application ready for deployment"
```

### Step 1.3: Create GitHub Repository and Push

1. Open your browser and go to [GitHub](https://github.com/new).
2. Create a new repository named `AI-Travel_Planner` (choose **Public** or **Private**; both work).
3. Do **NOT** check "Initialize with README" (you already have one).
4. Run the following commands to link and push:

```powershell
# Replace <YOUR_GITHUB_USERNAME> with your actual GitHub username
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/AI-Travel_Planner.git
git push -u origin main
```

---

## Part 2 — Deploy the FastAPI Backend to Render

[Render](https://render.com) is a modern cloud hosting platform with a generous free tier for Python web services.

### Option A: Standard Web Service Setup (Recommended)

1. Sign up or log in at [dashboard.render.com](https://dashboard.render.com/).
2. Click **New +** → **Web Service**.
3. Select **Build and deploy from a Git repository** and connect your GitHub account.
4. Select your `AI-Travel_Planner` repository.
5. Configure the service settings:

| Setting | Value |
| :--- | :--- |
| **Name** | `wayfarer-ai-api` (or a name of your choice) |
| **Region** | Select the region closest to you (e.g. Frankfurt, Oregon, Singapore) |
| **Branch** | `main` |
| **Root Directory** | *Leave blank* (defaults to repository root) |
| **Runtime** | `Python 3` |
| **Build Command** | `pip install -r backend/requirements.txt` |
| **Start Command** | `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT` |
| **Instance Type** | **Free** ($0/month) |

6. Scroll down to **Environment Variables** and add the following:

| Key | Value | Notes |
| :--- | :--- | :--- |
| `PYTHON_VERSION` | `3.12.7` | Matches the tested Python runtime |
| `APP_ENV` | `production` | Enables production error handling |
| `APP_ORIGIN` | `http://localhost:5173` | You will update this to your Vercel URL in Part 4 |
| `GOOGLE_API_KEY` | *Your actual Gemini API key* | Obtained from [Google AI Studio](https://aistudio.google.com/) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | The active, supported model |
| `REQUEST_TIMEOUT_SECONDS` | `120` | Generous timeout for complex reasoning |
| `AGENT_TEMPERATURE` | `0.2` | Grounded temperature |

7. Expand **Advanced Settings**:
   * **Health Check Path**: Set to `/api/health`
   * **Auto-Deploy**: `Yes`
8. Click **Create Web Service**.
9. Wait 2–3 minutes for the build to finish. Once deployed, Render will provide your public backend URL (e.g., `https://wayfarer-ai-api.onrender.com`).

---

## Part 3 — Deploy the React Frontend to Vercel

[Vercel](https://vercel.com) provides global edge hosting with free SSL for React and Vite applications.

### Step 3.1: Import Your Repository into Vercel

1. Sign up or log in at [vercel.com](https://vercel.com).
2. Click **Add New…** → **Project**.
3. Under "Import Git Repository", find and select your `AI-Travel_Planner` repository.
4. Configure the project build settings:

| Setting | Value | Notes |
| :--- | :--- | :--- |
| **Project Name** | `wayfarer-ai` | Your site name |
| **Framework Preset** | `Vite` | Auto-detected |
| **Root Directory** | Click **Edit** → select `frontend` | **Important: Select `frontend` folder** |
| **Build Command** | `npm run build` | Auto-configured |
| **Output Directory** | `dist` | Auto-configured |

### Step 3.2: Configure Frontend Environment Variables

Before clicking Deploy, expand the **Environment Variables** section:

| Name | Value |
| :--- | :--- |
| `VITE_API_BASE_URL` | Your Render backend URL (e.g. `https://wayfarer-ai-api.onrender.com`) |

> [!NOTE]
> Do NOT include a trailing slash in `VITE_API_BASE_URL` (use `https://your-service.onrender.com`, not `.../`).

5. Click **Deploy**.
6. In about 45–60 seconds, your site will be live at `https://wayfarer-ai.vercel.app` (or your chosen name).

---

## Part 4 — Connect Frontend and Backend (CORS Update)

Now that you have your live Vercel domain:

1. Return to [dashboard.render.com](https://dashboard.render.com/) → select your `wayfarer-ai-api` service.
2. Go to **Environment** in the left sidebar.
3. Find `APP_ORIGIN` and update its value to your Vercel URL:
   ```
   https://wayfarer-ai.vercel.app
   ```
   *(If you also want local development to work seamlessly, you can provide comma-separated values: `https://wayfarer-ai.vercel.app,http://localhost:5173`)*.
4. Click **Save Changes**. Render will automatically redeploy with the updated CORS permissions.

---

## Part 5 — Production Verification & Smoke Testing

### 1. Test Backend Health Endpoint

In PowerShell or terminal:

```powershell
curl -i https://<your-render-app>.onrender.com/api/health
```

Expected output:
```json
{
  "status": "ok",
  "service": "Wayfarer AI Travel Agent API",
  "version": "1.0.0",
  "environment": "production",
  "model_configured": true,
  "model_name": "gemini-3.5-flash-lite",
  "planning_mode": "langchain_agent",
  "docs_url": "/docs"
}
```

### 2. Test Weather Endpoint

```powershell
curl -i "https://<your-render-app>.onrender.com/api/weather?destination=delhi"
```

Expected output: HTTP `200 OK` with `is_live: true` and 4-day daily forecasts from Open-Meteo.

### 3. Test Full User Journey on Live Website

1. Open your Vercel URL in a browser: `https://<your-frontend>.vercel.app/#/`
2. Check the sidebar: Confirm the green dot and `Backend Online · gemini-3.5-flash-lite · AI Agent Ready`.
3. Go to **Trip Planner** (`#/planner`). Enter a brief (e.g. Mumbai to Delhi, 2 travellers, ₹80,000, Culture & Food).
4. Click **Create trip brief** → **Generate AI Itinerary**.
5. On the **AI Trip Planner** (`#/ai-planner`), click **Generate itinerary**.
6. Verify that the agent generates a 4-day plan with grounded flight, hotel, and itemized budget details.
7. Click through all other tabs (**Flight Search**, **Hotel Recommendations**, **Explore Places**, **Weather**, **Budget Planner**) to verify responsive charts and interactive filters.

---

## Part 6 — Free-Tier Limits, Cold Starts & Billing Awareness

Understanding the hosting platforms' free tiers prevents unexpected surprises:

### Render Free Web Service
* **Cost**: $0 / month (no credit card required on signup).
* **RAM / Compute**: 512 MB RAM, 0.1 shared CPU.
* **Instance Hours**: 750 free instance hours per month across all free services (more than enough for 1 service running 24/7 in a 744-hour month).
* **Inactivity Spin-Down (Cold Start)**: Free services automatically spin down after **15 minutes of inactivity**.
  * When a visitor opens the app after it has been asleep, the first request takes **45 to 60 seconds** to wake up.
  * The Wayfarer AI frontend includes an automatic status indicator informing users: *"Connecting to cloud API (may take ~45s on cold start)..."*
* **Bandwidth**: 100 GB outbound bandwidth included per month.

### Vercel Hobby Plan
* **Cost**: $0 / month for personal projects.
* **Bandwidth**: 100 GB / month.
* **Serverless Executions**: Unlimited static asset delivery on Vercel's global CDN.
* **SSL / TLS**: Automatic free SSL certificates with instant renewal.

### Google Gemini API (AI Studio)
* **Free Tier Quota**:
  * For `gemini-3.5-flash-lite` and `gemini-1.5-flash`: **15 Requests Per Minute (RPM)**, **1 Million Tokens Per Minute (TPM)**, and **1,500 Requests Per Day (RPD)**.
  * Suitable for academic project evaluation and testing.
  * You can monitor your token usage in the [Google Cloud / AI Studio Console](https://aistudio.google.com/).

---

## Troubleshooting Common Issues

| Symptom | Cause | Solution |
| :--- | :--- | :--- |
| **"Backend Offline" in sidebar** | Render service is asleep (cold start) | Wait 45–60 seconds and click the circular refresh icon in the sidebar. |
| **CORS error in browser console** | `APP_ORIGIN` does not match your Vercel URL | In Render Dashboard → Environment, ensure `APP_ORIGIN` is set to `https://<your-exact-app>.vercel.app` without a trailing slash. |
| **"Execution Notice: The agent could not complete..."** | Missing or invalid `GOOGLE_API_KEY` on Render | Check Render Dashboard → Environment Variables → confirm `GOOGLE_API_KEY` is set correctly. |
| **404 on page refresh on Vercel** | Non-hash routing without rewrite | Wayfarer AI uses `HashRouter` (`/#/...`), preventing 404s. Also, `frontend/vercel.json` provides SPA rewrites. |

---

*Wayfarer AI — Deployment Guide Prepared for Production.*

