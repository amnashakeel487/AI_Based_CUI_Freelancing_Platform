# Deployment Script for CUI Freelance Platform
# Run this from the repository root

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "CUI Freelance Platform - Deployment Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Check if vercel CLI is installed
Write-Host "Checking Vercel CLI..." -ForegroundColor Yellow
$vercelInstalled = Get-Command vercel -ErrorAction SilentlyContinue
if (-not $vercelInstalled) {
    Write-Host "❌ Vercel CLI not found!" -ForegroundColor Red
    Write-Host "Install it with: npm install -g vercel" -ForegroundColor Yellow
    exit 1
}
Write-Host "✅ Vercel CLI found" -ForegroundColor Green
Write-Host ""

# Ask what to deploy
Write-Host "What would you like to deploy?" -ForegroundColor Cyan
Write-Host "1. Backend only (FastAPI)"
Write-Host "2. Frontend only (React)"
Write-Host "3. Both (Backend + Frontend)"
Write-Host "4. Cancel"
Write-Host ""
$choice = Read-Host "Enter choice (1-4)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "Deploying Backend..." -ForegroundColor Cyan
        Write-Host "⚠️  Make sure you've set environment variables in Vercel Dashboard!" -ForegroundColor Yellow
        Write-Host ""
        
        # Deploy backend from root
        Write-Host "Running: vercel --prod" -ForegroundColor Gray
        vercel --prod
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "✅ Backend deployed successfully!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Next steps:" -ForegroundColor Yellow
            Write-Host "1. Test health endpoint: curl https://your-url.vercel.app/health"
            Write-Host "2. Update frontend VITE_API_URL with backend URL"
            Write-Host "3. Deploy frontend"
        }
    }
    
    "2" {
        Write-Host ""
        Write-Host "Deploying Frontend..." -ForegroundColor Cyan
        Write-Host "⚠️  Make sure VITE_API_URL points to deployed backend!" -ForegroundColor Yellow
        Write-Host ""
        
        # Deploy frontend
        Set-Location frontend
        Write-Host "Running: vercel --prod" -ForegroundColor Gray
        vercel --prod
        Set-Location ..
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "✅ Frontend deployed successfully!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Next steps:" -ForegroundColor Yellow
            Write-Host "1. Open your deployed URL in browser"
            Write-Host "2. Try registering/logging in"
            Write-Host "3. Check browser console for errors"
        }
    }
    
    "3" {
        Write-Host ""
        Write-Host "Deploying Backend first..." -ForegroundColor Cyan
        Write-Host "⚠️  Make sure you've set environment variables in Vercel Dashboard!" -ForegroundColor Yellow
        Write-Host ""
        
        # Deploy backend
        Write-Host "Running: vercel --prod (backend)" -ForegroundColor Gray
        vercel --prod
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "✅ Backend deployed!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Now deploying Frontend..." -ForegroundColor Cyan
            Write-Host ""
            
            # Deploy frontend
            Set-Location frontend
            Write-Host "Running: vercel --prod (frontend)" -ForegroundColor Gray
            vercel --prod
            Set-Location ..
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host ""
                Write-Host "✅ Both deployed successfully!" -ForegroundColor Green
                Write-Host ""
                Write-Host "Next steps:" -ForegroundColor Yellow
                Write-Host "1. Update frontend VITE_API_URL with backend URL in Vercel Dashboard"
                Write-Host "2. Redeploy frontend: cd frontend && vercel --prod"
                Write-Host "3. Test the application"
            }
        }
    }
    
    "4" {
        Write-Host "Deployment cancelled." -ForegroundColor Gray
        exit 0
    }
    
    default {
        Write-Host "Invalid choice. Exiting." -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "For detailed deployment guide, see:" -ForegroundColor Cyan
Write-Host "DEPLOYMENT.md" -ForegroundColor White
Write-Host "============================================" -ForegroundColor Cyan
