<div align="center">
  <h1>🚀 Multimodal Chat Facility</h1>
  <p>A production-grade full-stack gateway for Gemini and Groq AI providers.</p>
  <p><a href="https://gemini-groq-chatbot.vercel.app"><b>Live demo</b></a> (login required)</p>
</div>

<hr />

<h2>📋 Project Overview</h2>
<p>
  This project implements a high-performance multimodal chatbot application. It serves as a unified 
  gateway for <b>Google Gemini</b> and <b>Groq</b>, supporting text chat with both 
  providers and image input with Gemini, via a custom streaming interface. 
</p>

<h2>🛠️ Core Features</h2>
<ul>
  <li><b>Dual Provider Gateway:</b> Uses <code>gemini-3.5-flash-lite</code> (text and images) and <code>openai/gpt-oss-120b</code> on Groq (text only). </li>
  <li><b>Automatic Fallback:</b> If the selected provider returns an error, the request is retried with the other one and the UI shows a notice. </li>
  <li><b>Secure Authentication:</b> Dual-layer system with JWT access and refresh rotation. </li>
  <li><b>Resource Management:</b> In-memory rate limiting (10 requests per minute per user) and mid-call stream cancellation. </li>
  <li><b>Real-time UI:</b> Markdown rendering, optimistic media updates, and model selection. </li>
</ul>

<h2>🐛 Resolved Critical Bugs</h2>
<p>During development, the following architectural challenges were addressed:</p>
<ol>
  <li>
    <b>The "Double-Nesting" SSE Bug:</b> 
    Resolved a conflict where both the controller and router were wrapping data in SSE format, 
    causing JSON parsing failures on the frontend.
  </li>
  <li>
    <b>Provider Argument Mismatch:</b> 
    Fixed a crash in the <code>GroqProvider</code> where the streaming method was receiving 
    multimodal image data it wasn't signature-ready to handle.
  </li>
  <li>
    <b>Docker DNS Resolution:</b> 
    Corrected a <code>Temporary failure in name resolution</code> error by explicitly 
    configuring public DNS servers in the Docker container to reach Google API endpoints.
  </li>
</ol>

<h2>🏗️ Tech Stack</h2>
<ul>
  <li><b>Backend:</b> FastAPI (Python) </li>
  <li><b>Frontend:</b> React + Vite (TypeScript) </li>
  <li><b>Containerization:</b> Docker & Docker-Compose </li>
  <li><b>Hosting:</b> Vercel (frontend) and Render (backend) </li>
</ul>

<h2>🚀 Getting Started</h2>

1. Clone the repository:

   ```bash
   git clone https://github.com/bhargav-9/Gemini-Groq-chatbot.git
   cd Gemini-Groq-chatbot
   ```

2. Create `backend/.env`:

   ```env
   GEMINI_API_KEY=your-gemini-key
   GROQ_API_KEY=your-groq-key
   JWT_SECRET_KEY=a-long-random-string
   ```

3. Launch the entire stack:

   ```bash
   docker-compose up --build
   ```

4. Open http://localhost:5173 and log in with `admin` / `adminpass`. These defaults are for local use only.

<h2>⚙️ Environment Variables</h2>

| Variable | Used by | Required | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | Backend | For Gemini | Google Gemini API key |
| `GROQ_API_KEY` | Backend | For Groq | Groq API key |
| `JWT_SECRET_KEY` | Backend | Yes | Secret used to sign login tokens |
| `ADMIN_USERNAME` | Backend | No | Login username, default `admin` |
| `ADMIN_PASSWORD` | Backend | On Render | Login password. The app refuses to start on Render with the default |
| `ALLOWED_ORIGINS` | Backend | When deployed | Comma-separated frontend URLs allowed by CORS. Defaults to the local frontend |
| `VITE_API_BASE_URL` | Frontend | When deployed | Backend URL ending in `/api/v1`, read at build time |

<h2>☁️ Deployment</h2>

**Backend (Render):** create a Blueprint from this repository. [`render.yaml`](render.yaml) defines the Docker service and its `/health` check. Enter the API keys, admin password and `ALLOWED_ORIGINS` when prompted.

**Frontend (Vercel):** import the repository with the root directory set to `frontend` and the Vite preset. Set `VITE_API_BASE_URL` to `https://<your-render-service>.onrender.com/api/v1` before the first build.

Then set `ALLOWED_ORIGINS` on Render to the exact Vercel URL and redeploy.

The live demo runs on Render's free plan, which sleeps when idle, so the first request can take 50 seconds or more.
