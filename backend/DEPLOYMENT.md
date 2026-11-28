# Backend Deployment Guide

This guide covers deploying the CUI Freelance API backend to Infisical or other platforms.

## Files for Deployment

The following files have been created for deployment:

### 1. `runtime.txt`
Specifies the Python version:
```
python-3.11.9
```

### 2. `Procfile`
Tells the platform how to run the application:
```
web: uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

### 3. `requirements.txt`
Already exists - lists all Python dependencies

### 4. `app.json` (optional)
Configuration metadata for the deployment platform

## Deployment Steps for Infisical/Similar Platforms

### Step 1: Set Environment Variables

Before deploying, configure these environment variables in your Infisical dashboard:

**Required:**
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (keep secret!)
- `SUPABASE_JWT_SECRET` - JWT secret from Supabase
- `FRONTEND_ORIGIN` - Your frontend URL (e.g., https://yourapp.vercel.app)

**Optional:**
- `ENVIRONMENT` - Set to `production`
- `LOG_LEVEL` - Set to `INFO` or `WARNING`
- `ALLOWED_EMAIL_DOMAINS` - Comma-separated: `comsats.edu.pk,cuilahore.edu.pk`

### Step 2: Configure Build Settings

In your Infisical deployment settings:

**Build Command:**
```bash
pip install -r requirements.txt
```

**Start Command:**
```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

**Root Directory:**
- Set to `backend` if deploying from monorepo
- Or deploy only the `backend` folder

**Python Version:**
- 3.11 or higher

### Step 3: Deploy

1. Connect your GitHub repository to Infisical
2. Select the branch (usually `main` or `master`)
3. Configure the environment variables
4. Click "Deploy"

### Step 4: Verify Deployment

Once deployed, test these endpoints:

**Health Check:**
```
GET https://your-api-url.com/health
```

**Root Endpoint:**
```
GET https://your-api-url.com/
```

**API Documentation:**
```
GET https://your-api-url.com/docs
```

## Common Deployment Issues

### Issue: "Could not detect application language"

**Solution:** Ensure these files exist in your backend directory:
- `runtime.txt` (specifies Python version)
- `Procfile` (specifies run command)
- `requirements.txt` (lists dependencies)

### Issue: Module not found errors

**Solution:** Verify all imports in `app/main.py` are correct and all dependencies are in `requirements.txt`

### Issue: Port binding errors

**Solution:** The `Procfile` uses `$PORT` environment variable which the platform provides automatically. Don't hardcode a port number.

### Issue: CORS errors from frontend

**Solution:** Set `FRONTEND_ORIGIN` environment variable to your actual frontend URL (without trailing slash)

### Issue: Database connection errors

**Solution:** 
1. Verify `SUPABASE_URL` is correct
2. Verify `SUPABASE_SERVICE_ROLE_KEY` is the service role key (not anon key)
3. Check Supabase project is active and accessible

## Alternative Platforms

This backend can also be deployed to:

### Render.com
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Railway.app
- Automatically detects Python from `runtime.txt` and `Procfile`
- Just configure environment variables

### Heroku
- Uses `Procfile` and `runtime.txt` automatically
- Configure environment variables via CLI or dashboard

### Vercel/Netlify (Serverless)
- Requires modification to work with serverless functions
- Not recommended for FastAPI with WebSocket support

## Production Checklist

Before going live:

- [ ] Set `ENVIRONMENT=production` in environment variables
- [ ] Use strong `SUPABASE_SERVICE_ROLE_KEY` (never commit to git)
- [ ] Configure `FRONTEND_ORIGIN` to actual frontend domain
- [ ] Set `ALLOWED_EMAIL_DOMAINS` to appropriate domains
- [ ] Test all API endpoints
- [ ] Check CORS configuration
- [ ] Monitor logs for errors
- [ ] Set up health check monitoring
- [ ] Configure custom domain (optional)
- [ ] Enable HTTPS (usually automatic on platforms)

## Monitoring

After deployment, monitor:

1. **Application Logs** - Check for errors in Infisical logs panel
2. **Health Endpoint** - Set up monitoring for `/health`
3. **Response Times** - Track API performance
4. **Error Rates** - Monitor 4xx and 5xx errors

## Scaling

For production traffic:
- Increase instance count in Infisical settings
- Consider upgrading to a paid plan for better resources
- Monitor memory and CPU usage
- Optimize database queries if needed

## Support

If deployment fails:
1. Check the build logs in Infisical
2. Verify all environment variables are set
3. Ensure `runtime.txt`, `Procfile`, and `requirements.txt` are in the root of your backend directory
4. Contact Infisical support with specific error messages

## Quick Deploy Commands (Git)

```bash
# Make sure all deployment files are committed
cd backend
git add runtime.txt Procfile app.json requirements.txt
git commit -m "Add deployment configuration"
git push origin main

# Then redeploy in Infisical dashboard
```

---

**Note:** This backend requires Supabase to be properly configured. Without valid Supabase credentials, the application will start but authentication endpoints will not work.
