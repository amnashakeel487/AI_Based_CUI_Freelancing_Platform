# Running CUI Freelancing Platform Locally

## ✅ Project is Now Running!

Your development servers are running and accessible:

### 🚀 Servers

**Frontend (React + Vite)**
- URL: http://localhost:5173
- Status: ✅ Running
- Framework: Vite 5.4.21

**Backend (FastAPI)**
- URL: http://localhost:8000
- Status: ✅ Running
- Health Check: http://localhost:8000/health
- API Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### 📡 API Endpoints

**Health Check:**
```bash
curl http://localhost:8000/health
# Response: {"status":"healthy","service":"cui-freelance-api","version":"0.3.0"}
```

**API Documentation:**
- Interactive Swagger UI: http://localhost:8000/docs
- ReDoc Documentation: http://localhost:8000/redoc

**API Base URL:**
- All endpoints: http://localhost:8000/api/v1/

---

## 🔧 Configuration

### Backend Environment (.env)
```
SUPABASE_URL=https://xwnzfvcibvmmwpzydhxz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=***
SUPABASE_JWT_SECRET=***
ALLOWED_EMAIL_DOMAINS=comsats.edu.pk,cuilahore.edu.pk,cuivehari.edu.pk,cuiatd.edu.pk,gmail.com
FRONTEND_ORIGIN=http://localhost:5173
ENVIRONMENT=development
```

### Frontend Environment (.env)
```
VITE_SUPABASE_URL=https://xwnzfvcibvmmwpzydhxz.supabase.co
VITE_SUPABASE_ANON_KEY=***
VITE_API_URL=http://localhost:8000/api/v1
```

---

## 🛠️ Development Commands

### Backend Commands

**Start backend server:**
```bash
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Run tests:**
```bash
cd backend
.\.venv\Scripts\Activate.ps1
pytest
```

**Run linter:**
```bash
cd backend
.\.venv\Scripts\Activate.ps1
ruff check .
```

**Format code:**
```bash
cd backend
.\.venv\Scripts\Activate.ps1
black .
```

### Frontend Commands

**Start frontend server:**
```bash
cd frontend
npm run dev
```

**Build for production:**
```bash
cd frontend
npm run build
```

**Preview production build:**
```bash
cd frontend
npm run preview
```

**Lint:**
```bash
cd frontend
npm run lint
```

---

## 📂 Project Structure

```
AI_Based_CUI_Freelancing_Platform/
├── backend/
│   ├── .venv/                 # Python virtual environment (✅ Created)
│   ├── app/
│   │   ├── main.py           # FastAPI application
│   │   ├── config.py         # Settings
│   │   ├── db.py             # Supabase client
│   │   ├── deps.py           # Dependencies
│   │   ├── routers/          # API route modules
│   │   ├── schemas/          # Pydantic models
│   │   └── services/         # Business logic
│   ├── .env                  # Environment variables
│   └── requirements.txt      # Python dependencies
│
├── frontend/
│   ├── node_modules/         # NPM packages (✅ Installed)
│   ├── src/                  # React source code
│   ├── .env                  # Frontend environment variables
│   └── package.json          # NPM dependencies
│
├── supabase/                 # Database migrations
└── docs/                     # Documentation
```

---

## 🌐 Access Points

### Local Development

**Frontend Application:**
- Open: http://localhost:5173

**Backend API:**
- Health: http://localhost:8000/health
- Root: http://localhost:8000/
- API: http://localhost:8000/api/v1/

**Interactive API Documentation:**
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Database

**Supabase Dashboard:**
- URL: https://app.supabase.com
- Project: https://xwnzfvcibvmmwpzydhxz.supabase.co

---

## 🔑 Authentication & Testing

### Allowed Email Domains
- comsats.edu.pk
- cuilahore.edu.pk
- cuivehari.edu.pk
- cuiatd.edu.pk
- gmail.com

### Password Reset
If you forget your password:
1. Go to Supabase Dashboard: https://app.supabase.com
2. Navigate to Authentication → Users
3. Find your account
4. Click "Send password reset email"

### Create New Test Account
Register through the frontend at: http://localhost:5173

---

## 🧪 Testing the Application

### 1. Test Backend Health
```powershell
Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing
# Expected: {"status":"healthy","service":"cui-freelance-api","version":"0.3.0"}
```

### 2. Test API Documentation
Open in browser: http://localhost:8000/docs

### 3. Test Authentication Endpoint
```powershell
Invoke-WebRequest -Uri "http://localhost:8000/api/v1/auth/validate-registration" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"test@cuilahore.edu.pk"}' `
  -UseBasicParsing
```

### 4. Test Frontend
Open in browser: http://localhost:5173

---

## 🔍 Monitoring Logs

### Backend Logs (Real-time)
Backend server shows:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Started server process
INFO:     Application startup complete.
Starting CUI Freelance API in development mode
Allowed email domains: ['comsats.edu.pk', 'cuilahore.edu.pk', 'cuivehari.edu.pk', 'cuiatd.edu.pk', 'gmail.com']
```

### Frontend Logs (Real-time)
Frontend server shows:
```
VITE v5.4.21  ready in 3382 ms
➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

---

## 🛑 Stopping the Servers

The servers are running in background processes in your Kiro IDE. To stop them:

1. **Via Kiro:** Use the terminal panel to stop the processes
2. **Via Command Line:** 
   - Find the process: `Get-Process | Where-Object {$_.ProcessName -like "*python*" -or $_.ProcessName -like "*node*"}`
   - Stop: `Stop-Process -Id <ProcessId>`

---

## 🚨 Troubleshooting

### Backend Issues

**Port 8000 already in use:**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process
```

**Module import errors:**
```bash
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Supabase connection errors:**
- Check `.env` file has correct SUPABASE_URL and keys
- Verify Supabase project is not paused

### Frontend Issues

**Port 5173 already in use:**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess | Stop-Process
```

**Module not found errors:**
```bash
cd frontend
npm install
```

**API connection errors:**
- Verify backend is running on port 8000
- Check VITE_API_URL in frontend/.env

---

## 📋 Development Workflow

1. **Start Development:**
   - Backend and frontend servers are already running
   - Open http://localhost:5173 in your browser

2. **Make Changes:**
   - Backend: Edit files in `backend/app/` - auto-reload enabled
   - Frontend: Edit files in `frontend/src/` - hot module replacement enabled

3. **Test Changes:**
   - Frontend changes appear immediately in browser
   - Backend changes trigger automatic server restart
   - API documentation updates at http://localhost:8000/docs

4. **Commit Changes:**
   ```bash
   git add .
   git commit -m "Your commit message"
   git push origin main
   ```

---

## 🎯 Next Steps

1. **Register a new account** at http://localhost:5173
2. **Explore the API** at http://localhost:8000/docs
3. **Test freelancer features:**
   - Create profile
   - Add skills
   - Build portfolio
   - Browse projects
4. **Test client features:**
   - Post projects
   - Browse freelancers
   - Review bids

---

## ✅ System Status

| Component | Status | URL |
|-----------|--------|-----|
| Backend API | ✅ Running | http://localhost:8000 |
| Frontend App | ✅ Running | http://localhost:5173 |
| Supabase DB | ✅ Connected | https://xwnzfvcibvmmwpzydhxz.supabase.co |
| API Docs | ✅ Available | http://localhost:8000/docs |

**Everything is ready for development!** 🎉
