# Deployment Guide - CUI Freelance Platform

This guide explains how to deploy both the backend and frontend to Vercel.

## Prerequisites

- Vercel account
- Vercel CLI installed: `npm i -g vercel`
- Git repository connected to Vercel

## Backend Deployment (FastAPI on Vercel)

### 1. Environment Variables

Set these in your Vercel project settings (Dashboard → Project → Settings → Environment Variables):

```
SUPABASE_URL=https://xwnzfvcibvmmwpzydhxz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjMzNzQ0OSwiZXhwIjoyMTA3OTEzNDQ5fQ.w_a1OYsDMKhoKjaOfU6qkn-mWVYmKRQ4yKzkhM21EV4
SUPABASE_JWT_SECRET="K631Q7VMfeAdDohQ8wTFYR5Pl3LlgDIwgZ9lqvbY7vMz7zUZ7tq374xaQBcP5cejzAZy5VvDXoY/ajzNk25iTg=="
ALLOWED_EMAIL_DOMAINS=comsats.edu.pk,cuilahore.edu.pk,cuivehari.edu.pk,cuiatd.edu.pk,gmail.com
FRONTEND_ORIGIN=https://ai-based-cui-freelancing-platform.vercel.app
LOG_LEVEL=INFO
ENVIRONMENT=production
```

### 2. Deploy Backend

The backend is configured to deploy from the root directory:

```bash
# From repository root
vercel --prod
```

Vercel will:
- Detect `index.py` as the FastAPI entrypoint
- Install dependencies from `requirements.txt`
- Deploy the backend as a serverless function

### 3. Verify Backend Deployment

After deployment, test the backend:

```bash
curl https://your-backend-url.vercel.app/health
# Should return: {"status":"healthy","service":"cui-freelance-api","version":"0.3.0"}

curl https://your-backend-url.vercel.app/api/v1/auth/me
# Should return 401 (authentication required) - this confirms routing works
```

## Frontend Deployment (React + Vite on Vercel)

### 1. Update Frontend Environment Variables

The frontend has two environment files:
- `.env` - for local development (uses `http://localhost:8000`)
- `.env.production` - for Vercel deployment (uses deployed backend)

Vercel will automatically use `.env.production` during build.

### 2. Deploy Frontend

```bash
cd frontend
vercel --prod
```

Or configure in Vercel Dashboard:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

### 3. Environment Variables in Vercel Dashboard

Set these in Vercel project settings:

```
VITE_SUPABASE_URL=https://xwnzfvcibvmmwpzydhxz.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMzc0NDksImV4cCI6MjEwNzkxMzQ0OX0.VKWA4yoe-szdsocBNrcK5Q8G3iWlMXuka0pBYM-WYdA
VITE_API_URL=https://your-backend-url.vercel.app/api/v1
```

**Important:** Replace `your-backend-url.vercel.app` with your actual backend Vercel URL!

## Complete Deployment Workflow

### Option 1: Monorepo Deployment (Recommended)

Deploy both backend and frontend from the same Vercel project:

1. **Configure Vercel Project Settings:**
   - Root Directory: `.` (empty - use repository root)
   - Framework Preset: Other

2. **Backend Configuration:**
   - Add environment variables as listed above
   - Backend will be accessible at: `https://your-project.vercel.app/api/v1/*`
   - Frontend will be at: `https://your-project.vercel.app/*`

3. **Update Frontend URL:**
   ```
   VITE_API_URL=https://your-project.vercel.app/api/v1
   ```

### Option 2: Separate Projects

1. **Create two Vercel projects:**
   - `cui-freelance-backend` (root directory: `.`)
   - `cui-freelance-frontend` (root directory: `frontend`)

2. **Deploy backend first**, get the URL

3. **Update frontend** `VITE_API_URL` with backend URL

4. **Deploy frontend**

## Testing Deployment

After both are deployed:

1. **Test Backend:**
   ```bash
   curl https://your-backend.vercel.app/health
   ```

2. **Test Frontend:**
   - Open `https://your-frontend.vercel.app` in browser
   - Try to register/login
   - Check browser console for any errors

3. **Test API Integration:**
   - Open browser DevTools → Network tab
   - Try to register a new account
   - Verify requests go to your deployed backend
   - Should NOT see any CORS errors

## Troubleshooting

### "Failed to fetch" Error

**Cause:** Frontend can't reach backend
**Fix:**
- Verify `VITE_API_URL` points to deployed backend (not localhost)
- Check backend is deployed and responding
- Verify CORS allows frontend domain

### CORS Errors

**Cause:** Backend not allowing frontend origin
**Fix:**
- Update backend `FRONTEND_ORIGIN` to match deployed frontend URL
- Redeploy backend
- Clear browser cache

### 500 Internal Server Error

**Cause:** Backend configuration issue
**Fix:**
- Check Vercel logs: `vercel logs`
- Verify all environment variables are set
- Check Supabase credentials are correct

### Authentication Not Working

**Cause:** JWT secret mismatch or Supabase config
**Fix:**
- Verify `SUPABASE_JWT_SECRET` matches Supabase project settings
- Verify `SUPABASE_SERVICE_ROLE_KEY` is correct
- Check Supabase project is active

## Post-Deployment Checklist

- [ ] Backend health check returns 200
- [ ] Frontend loads without errors
- [ ] User registration works
- [ ] User login works
- [ ] Dashboard loads after login
- [ ] API requests work (check Network tab)
- [ ] No CORS errors in console
- [ ] All environment variables set correctly

## Vercel Configuration Files

- **Root `vercel.json`** - Backend deployment config
- **`frontend/vercel.json`** - Frontend SPA routing config
- **`index.py`** - FastAPI entrypoint for Vercel
- **`requirements.txt`** - Python dependencies for backend

## Important Notes

1. **Never commit secrets** - Use Vercel environment variables
2. **Backend cold starts** - First request may be slow (serverless warmup)
3. **Free tier limits** - Vercel free tier has function execution limits
4. **Database connections** - Supabase handles connection pooling
5. **Logs** - View in Vercel dashboard or use `vercel logs`

## Support

If you encounter issues:
1. Check Vercel logs: `vercel logs --follow`
2. Check browser console for frontend errors
3. Verify all environment variables are set
4. Test backend health endpoint directly
