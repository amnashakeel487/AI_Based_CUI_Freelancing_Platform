# Setting Up Environment Variables in Vercel

## Step-by-Step Guide

### 1. Go to Vercel Dashboard
1. Open https://vercel.com/dashboard
2. Select your project: `ai-based-cui-freelancing-platform`
3. Click **Settings** tab
4. Click **Environment Variables** in left sidebar

### 2. Add Backend Environment Variables

Click **Add New** and add each variable:

#### Required Variables:

**SUPABASE_URL**
```
https://xwnzfvcibvmmwpzydhxz.supabase.co
```

**SUPABASE_SERVICE_ROLE_KEY**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjMzNzQ0OSwiZXhwIjoyMTA3OTEzNDQ5fQ.w_a1OYsDMKhoKjaOfU6qkn-mWVYmKRQ4yKzkhM21EV4
```

**SUPABASE_JWT_SECRET**
```
K631Q7VMfeAdDohQ8wTFYR5Pl3LlgDIwgZ9lqvbY7vMz7zUZ7tq374xaQBcP5cejzAZy5VvDXoY/ajzNk25iTg==
```

**ALLOWED_EMAIL_DOMAINS**
```
comsats.edu.pk,cuilahore.edu.pk,cuivehari.edu.pk,cuiatd.edu.pk,gmail.com
```

**FRONTEND_ORIGIN**
```
https://ai-based-cui-freelancing-platform.vercel.app
```

**LOG_LEVEL**
```
INFO
```

**ENVIRONMENT**
```
production
```

### 3. Add Frontend Environment Variables

If deploying frontend separately, add these:

**VITE_SUPABASE_URL**
```
https://xwnzfvcibvmmwpzydhxz.supabase.co
```

**VITE_SUPABASE_ANON_KEY**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMzc0NDksImV4cCI6MjEwNzkxMzQ0OX0.VKWA4yoe-szdsocBNrcK5Q8G3iWlMXuka0pBYM-WYdA
```

**VITE_API_URL**
```
https://ai-based-cui-freelancing-platform.vercel.app/api/v1
```

⚠️ **Important:** Update `VITE_API_URL` with your actual backend URL after deployment!

### 4. Apply to Environments

For each variable, select which environments to apply to:
- ✅ **Production** (required)
- ✅ **Preview** (optional, recommended)
- ✅ **Development** (optional)

### 5. Save and Redeploy

After adding all variables:
1. Click **Save**
2. Go to **Deployments** tab
3. Click **...** menu on latest deployment
4. Click **Redeploy**

This will rebuild with the new environment variables.

## Quick Copy-Paste Version

For faster setup, copy this JSON and paste in Vercel CLI:

### Backend Variables (vercel.json would need these):
```json
{
  "SUPABASE_URL": "https://xwnzfvcibvmmwpzydhxz.supabase.co",
  "SUPABASE_SERVICE_ROLE_KEY": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bnpmdmNpYnZtbXdwenlkaHh6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjMzNzQ0OSwiZXhwIjoyMTA3OTEzNDQ5fQ.w_a1OYsDMKhoKjaOfU6qkn-mWVYmKRQ4yKzkhM21EV4",
  "SUPABASE_JWT_SECRET": "K631Q7VMfeAdDohQ8wTFYR5Pl3LlgDIwgZ9lqvbY7vMz7zUZ7tq374xaQBcP5cejzAZy5VvDXoY/ajzNk25iTg==",
  "ALLOWED_EMAIL_DOMAINS": "comsats.edu.pk,cuilahore.edu.pk,cuivehari.edu.pk,cuiatd.edu.pk,gmail.com",
  "FRONTEND_ORIGIN": "https://ai-based-cui-freelancing-platform.vercel.app",
  "LOG_LEVEL": "INFO",
  "ENVIRONMENT": "production"
}
```

## Verification

After deployment, test:

```bash
# Test backend health
curl https://ai-based-cui-freelancing-platform.vercel.app/health

# Test API endpoint
curl https://ai-based-cui-freelancing-platform.vercel.app/api/v1/auth/validate-registration \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"email":"test@cuilahore.edu.pk"}'
```

Both should return successful responses (not 500 errors).
