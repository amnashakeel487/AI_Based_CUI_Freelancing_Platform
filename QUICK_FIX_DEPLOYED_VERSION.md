# Quick Fix: Make Deployed Version Work

## Problem
Your Vercel deployed frontend shows "Failed to fetch" because it's trying to connect to `http://localhost:8000`, which doesn't exist in production.

## Solution Summary
1. Set up environment variables in Vercel Dashboard
2. Redeploy the application
3. Test that it works

---

## Step-by-Step Fix

### Step 1: Set Environment Variables in Vercel

1. Go to: https://vercel.com/dashboard
2. Select project: `ai-based-cui-freelancing-platform`
3. Click **Settings** → **Environment Variables**
4. Add these variables (click **Add New** for each):

| Name | Value | Environment |
|------|-------|-------------|
| `SUPABASE_URL` | `https://xwnzfvcibvmmwpzydhxz.supabase.co` | Production, Preview, Development |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjMzNzQ0OSwiZXhwIjoyMTA3OTEzNDQ5fQ.w_a1OYsDMKhoKjaOfU6qkn-mWVYmKRQ4yKzkhM21EV4` | Production |
| `SUPABASE_JWT_SECRET` | `K631Q7VMfeAdDohQ8wTFYR5Pl3LlgDIwgZ9lqvbY7vMz7zUZ7tq374xaQBcP5cejzAZy5VvDXoY/ajzNk25iTg==` | Production |
| `ALLOWED_EMAIL_DOMAINS` | `comsats.edu.pk,cuilahore.edu.pk,cuivehari.edu.pk,cuiatd.edu.pk,gmail.com` | Production |
| `FRONTEND_ORIGIN` | `https://ai-based-cui-freelancing-platform.vercel.app` | Production |
| `LOG_LEVEL` | `INFO` | Production |
| `ENVIRONMENT` | `production` | Production |
| `VITE_SUPABASE_URL` | `https://xwnzfvcibvmmwpzydhxz.supabase.co` | Production, Preview, Development |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMzc0NDksImV4cCI6MjEwNzkxMzQ0OX0.VKWA4yoe-szdsocBNrcK5Q8G3iWlMXuka0pBYM-WYdA` | Production, Preview, Development |
| `VITE_API_URL` | `https://ai-based-cui-freelancing-platform.vercel.app/api/v1` | Production, Preview, Development |

**Screenshot guide:**
- For each variable: Click "Add New"
- Enter **Name** (exactly as shown above)
- Enter **Value** (copy entire string)
- Check **Production** checkbox
- Click **Save**

### Step 2: Commit and Push Changes

```bash
git add .
git commit -m "Configure for Vercel production deployment"
git push origin main
```

**Note:** `.env.production` is intentionally NOT committed (it's in .gitignore). Environment variables are set in Vercel Dashboard instead, which is more secure.

Vercel will automatically detect the push and redeploy.

**OR** manually redeploy:
1. Go to Vercel Dashboard
2. Click **Deployments** tab
3. Click **...** on latest deployment
4. Click **Redeploy**

### Step 3: Wait for Deployment

Wait 2-3 minutes for Vercel to:
- Build the application
- Apply environment variables
- Deploy to production

Watch the deployment status in Vercel Dashboard.

### Step 4: Test the Deployment

1. **Test Backend Health:**
   Open in browser or use curl:
   ```
   https://ai-based-cui-freelancing-platform.vercel.app/health
   ```
   Should return: `{"status":"healthy","service":"cui-freelance-api","version":"0.3.0"}`

2. **Test API Endpoint:**
   ```bash
   curl https://ai-based-cui-freelancing-platform.vercel.app/api/v1/auth/validate-registration \
     -X POST \
     -H "Content-Type: application/json" \
     -d '{"email":"test@cuilahore.edu.pk"}'
   ```
   Should return: `{"valid":true,"message":"Email domain is valid",...}`

3. **Test Frontend:**
   - Open: https://ai-based-cui-freelancing-platform.vercel.app
   - Try to register a new account
   - Should NOT see "Failed to fetch" error
   - Registration should work!

---

## What Was Changed?

### Files Created/Modified:

1. **`vercel.json`** - Backend deployment configuration
2. **`frontend/.env.production`** - Production API URL
3. **`backend/app/main.py`** - Updated CORS to allow Vercel domain
4. **`DEPLOYMENT.md`** - Full deployment guide
5. **`setup-vercel-env.md`** - Environment variable setup guide

### Key Changes:

- **Backend CORS:** Now allows `https://ai-based-cui-freelancing-platform.vercel.app`
- **Frontend API URL:** Changed from `localhost:8000` to deployed Vercel URL
- **Environment Variables:** Properly configured for production

---

## Troubleshooting

### Still seeing "Failed to fetch"?

1. **Check Vercel logs:**
   ```bash
   vercel logs --follow
   ```

2. **Check browser console:**
   - Open DevTools (F12)
   - Go to Console tab
   - Look for error messages
   - Check Network tab for failed requests

3. **Verify environment variables:**
   - Go to Vercel Dashboard → Settings → Environment Variables
   - Confirm all variables are set
   - Values should NOT show `localhost`

4. **Clear browser cache:**
   - Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
   - Or clear cache manually in browser settings

### CORS errors?

Check that `FRONTEND_ORIGIN` in Vercel Dashboard matches your actual deployed URL exactly:
```
https://ai-based-cui-freelancing-platform.vercel.app
```
(No trailing slash!)

### 500 Server Error?

Backend configuration issue:
1. Check Vercel logs
2. Verify `SUPABASE_SERVICE_ROLE_KEY` is correct
3. Verify `SUPABASE_JWT_SECRET` is correct
4. Redeploy after fixing

---

## Success Checklist

- [ ] All environment variables set in Vercel Dashboard
- [ ] Code committed and pushed to GitHub
- [ ] Vercel deployment completed successfully
- [ ] `/health` endpoint returns 200 OK
- [ ] Frontend loads without console errors
- [ ] Registration form works (no "Failed to fetch")
- [ ] Can create new account successfully

---

## Need Help?

1. Check deployment logs in Vercel Dashboard
2. Review `DEPLOYMENT.md` for detailed guide
3. Check browser console for frontend errors
4. Test backend endpoints directly with curl

## Current Status

- ✅ Local version works (`http://localhost:5173`)
- ⏳ Deployed version needs environment variables
- 📝 All configuration files are ready
- 🚀 Ready to deploy!

Just follow the steps above and your deployed version will work! 🎉
