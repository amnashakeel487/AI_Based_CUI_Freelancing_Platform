# FastAPI Backend Deployment on Vercel

This guide covers deploying the CUI Freelance API backend to Vercel's serverless platform.

## 🏗️ Architecture

Your FastAPI backend is deployed as a **serverless function** on Vercel:

```
Vercel Request → api/index.py → Mangum Adapter → app.main:app (FastAPI)
```

### Key Components:

1. **`vercel.json`** - Vercel configuration
2. **`api/index.py`** - Serverless function entrypoint
3. **`requirements.txt`** (root) - Production dependencies + Mangum
4. **`backend/app/main.py`** - Your existing FastAPI app (unchanged)

## 📁 File Structure

```
AI_Based_CUI_Freelancing_Platform/
├── vercel.json                    # ✅ Vercel configuration
├── requirements.txt               # ✅ Prod deps + Mangum adapter
├── .vercelignore                  # ✅ Exclude dev files
├── api/
│   └── index.py                   # ✅ Serverless entrypoint
├── backend/
│   ├── app/
│   │   ├── main.py               # ✅ Your FastAPI app (UNCHANGED)
│   │   ├── config.py             # ✅ Settings (UNCHANGED)
│   │   ├── db.py                 # ✅ Supabase client (UNCHANGED)
│   │   ├── deps.py               # ✅ Auth logic (UNCHANGED)
│   │   ├── routers/              # ✅ All routes (UNCHANGED)
│   │   └── schemas/              # ✅ All schemas (UNCHANGED)
│   └── requirements-prod.txt     # ✅ Production dependencies
└── frontend/                      # (Deploy separately to Vercel)
```

## 🚀 Deployment Steps

### 1. **Set Environment Variables in Vercel Dashboard**

Go to your Vercel project → Settings → Environment Variables:

**Required Variables:**
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_JWT_SECRET=your-jwt-secret
FRONTEND_ORIGIN=https://your-frontend.vercel.app
ENVIRONMENT=production
ALLOWED_EMAIL_DOMAINS=comsats.edu.pk,cuilahore.edu.pk,cuivehari.edu.pk,cuiatd.edu.pk
```

**Important:**
- Use **Production** environment for all variables
- Never commit secrets to Git
- Get values from your Supabase project settings

### 2. **Deploy from GitHub**

**Option A: Vercel Dashboard**
1. Go to [vercel.com](https://vercel.com)
2. Click "Add New Project"
3. Import your GitHub repository
4. Vercel auto-detects configuration from `vercel.json`
5. Add environment variables
6. Click "Deploy"

**Option B: Vercel CLI**
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### 3. **Verify Deployment**

After deployment completes, test these endpoints:

**Health Check:**
```bash
curl https://your-api.vercel.app/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "cui-freelance-api",
  "version": "0.3.0"
}
```

**Root Endpoint:**
```bash
curl https://your-api.vercel.app/
```

**API Documentation:**
```
https://your-api.vercel.app/docs
```

## 🔧 How It Works

### **Request Flow:**

1. **Request arrives:** `https://your-api.vercel.app/api/v1/auth/me`
2. **Vercel routes to:** `api/index.py` (serverless function)
3. **`api/index.py` does:**
   - Adds `backend/` to Python path
   - Imports `app.main:app` (your FastAPI app)
   - Wraps it with Mangum adapter
   - Returns serverless handler
4. **Mangum adapter:**
   - Converts Vercel's Lambda event → ASGI request
   - Passes to FastAPI
   - Converts ASGI response → Lambda response
5. **FastAPI processes:**
   - Routes to correct endpoint
   - Runs auth middleware
   - Queries Supabase
   - Returns JSON response

### **Why Mangum?**

FastAPI is an **ASGI** application, but Vercel uses **AWS Lambda** underneath (which expects a specific handler format). Mangum bridges this gap:

```python
# Without Mangum (doesn't work on Vercel):
handler = app  # ❌ Vercel doesn't understand ASGI

# With Mangum (works on Vercel):
handler = Mangum(app, lifespan="off")  # ✅ Converts ASGI → Lambda
```

### **Path Resolution:**

```python
# api/index.py adds backend to path:
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

# Now this works:
from app.main import app          # ✅ Finds backend/app/main.py
from app.config import get_settings  # ✅ Finds backend/app/config.py
```

## 📦 Dependencies

### **Root `requirements.txt`:**
```txt
-r backend/requirements-prod.txt
mangum>=0.17.0
```

This ensures:
1. All production dependencies are installed from `backend/requirements-prod.txt`
2. Mangum adapter is added for serverless compatibility
3. Dev dependencies (pytest, black, ruff) are excluded

### **What Gets Installed:**
```
fastapi
uvicorn
python-multipart
pydantic
pydantic-settings
supabase
httpx
email-validator
python-jose[cryptography]
mangum  ← Added for Vercel
```

## ⚡ Serverless Considerations

### **Cold Starts:**
- First request after inactivity may take 1-3 seconds
- Subsequent requests are fast (<100ms)
- Mitigate with:
  - Keep-alive pings from frontend
  - Vercel Pro plan (reduces cold starts)

### **Lifespan Events:**
```python
# In api/index.py:
handler = Mangum(app, lifespan="off")
```

`lifespan="off"` is set because:
- FastAPI's `@asynccontextmanager` lifespan runs on startup/shutdown
- In serverless, functions start/stop frequently
- Setting lifespan to "off" prevents startup delays

### **Supabase Connections:**
- Supabase client is recreated on each function invocation
- Uses `@lru_cache` to cache within a single request
- Serverless functions don't maintain persistent connections

### **File Uploads:**
- File uploads work via `python-multipart`
- Vercel has 4.5MB request body limit (free plan)
- For larger files, use Supabase Storage with signed URLs

## 🔒 Security

### **Environment Variables:**
- Set in Vercel dashboard only
- Never in code or `.env` files
- Vercel encrypts them at rest

### **CORS:**
Your existing CORS configuration in `app/main.py` works:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

Update `FRONTEND_ORIGIN` environment variable to your Vercel frontend URL.

### **Supabase Keys:**
- Use service role key (has RLS bypass)
- Backend validates user tokens via `supabase.auth.get_user()`
- RLS policies still apply for client-side queries

## 🐛 Troubleshooting

### **Build Fails:**
```
Error: No such file or directory: 'backend/app/main.py'
```
**Solution:** Ensure `vercel.json` and `api/index.py` are in repository root.

### **Import Errors:**
```
ModuleNotFoundError: No module named 'app'
```
**Solution:** Check `sys.path.insert()` in `api/index.py` points to correct backend directory.

### **500 Internal Server Error:**
```
Check Vercel Function Logs:
1. Go to Vercel Dashboard
2. Select your project
3. Click "Functions" tab
4. View logs for errors
```

Common issues:
- Missing environment variables
- Supabase credentials incorrect
- Database query errors

### **CORS Errors:**
```
Access-Control-Allow-Origin missing
```
**Solution:** 
1. Set `FRONTEND_ORIGIN` to your actual frontend URL
2. Don't include trailing slash
3. Use HTTPS in production

### **Cold Start Timeout:**
```
Function execution timed out
```
**Solution:**
- Optimize imports (move heavy imports inside functions if possible)
- Reduce startup logic
- Consider Vercel Pro plan (longer timeout limits)

## 📊 Monitoring

### **Vercel Analytics:**
- View request count, response times
- Monitor cold start frequency
- Track errors and 5xx responses

### **Custom Logging:**
```python
# In your routes:
import logging
logger = logging.getLogger(__name__)

@router.get("/test")
def test():
    logger.info("Test endpoint called")  # Shows in Vercel logs
    return {"status": "ok"}
```

View logs:
```bash
vercel logs your-deployment-url
```

## 🔄 Updates

To deploy updates:

**Method 1: Git Push (Recommended)**
```bash
git add .
git commit -m "Update backend"
git push origin main
# Vercel auto-deploys on push to main
```

**Method 2: Vercel CLI**
```bash
vercel --prod
```

## 🎯 Performance Tips

1. **Cache Supabase Client:**
   - Already done with `@lru_cache` in `backend/app/db.py` ✅

2. **Optimize Imports:**
   - Import only what you need
   - Avoid importing entire modules

3. **Database Queries:**
   - Use `.select()` with specific fields
   - Add proper indexes in Supabase
   - Use `.limit()` for large datasets

4. **Response Size:**
   - Keep JSON responses under 6MB (Vercel limit)
   - Use pagination for list endpoints

## 🆚 Vercel vs Other Platforms

| Feature | Vercel | Heroku/Railway | Render |
|---------|--------|----------------|--------|
| **Type** | Serverless | Container | Container |
| **Cold Starts** | Yes (1-3s) | No | No |
| **Pricing** | Free tier generous | Free tier limited | Free tier OK |
| **WebSockets** | Limited | Full support | Full support |
| **Persistent Connections** | No | Yes | Yes |
| **Build Time** | Fast | Medium | Medium |
| **Best For** | API-only backends | Full-stack apps | Long-running services |

## ✅ Deployment Checklist

Before deploying:

- [ ] Committed `vercel.json` to repository root
- [ ] Committed `api/index.py` to repository
- [ ] Updated root `requirements.txt` with Mangum
- [ ] Set all environment variables in Vercel dashboard
- [ ] Updated `FRONTEND_ORIGIN` to actual frontend URL
- [ ] Verified Supabase credentials
- [ ] Tested locally with `vercel dev` (optional)
- [ ] Removed sensitive data from code
- [ ] Verified `.vercelignore` excludes dev files

After deployment:

- [ ] Test `/health` endpoint
- [ ] Test `/docs` endpoint
- [ ] Test authentication endpoints
- [ ] Check Vercel function logs for errors
- [ ] Update frontend API URL to Vercel backend URL
- [ ] Test CORS from frontend
- [ ] Monitor cold start times
- [ ] Set up error alerting (optional)

## 🎉 Summary

Your FastAPI backend is now deployed as a serverless function on Vercel:

**What Changed:**
- ✅ Added `vercel.json` configuration
- ✅ Created `api/index.py` entrypoint
- ✅ Updated root `requirements.txt` with Mangum
- ✅ Added `.vercelignore` for optimization

**What Stayed the Same:**
- ✅ All backend code in `backend/app/`
- ✅ All routes, schemas, authentication logic
- ✅ Supabase integration
- ✅ Database operations
- ✅ CORS configuration

**URLs:**
- API: `https://your-project.vercel.app`
- Docs: `https://your-project.vercel.app/docs`
- Health: `https://your-project.vercel.app/health`

---

**Need help?** Check Vercel's logs at: Dashboard → Functions → View Logs
