"""
Vercel FastAPI entrypoint.

According to official Vercel FastAPI documentation, Vercel looks for a FastAPI
instance named 'app' at supported entrypoints in the repository root:
  - app.py, index.py, server.py, main.py, wsgi.py, or asgi.py

This file imports the existing FastAPI application from backend/app/main.py
and exports it as 'app' for Vercel to detect and deploy.

All backend application code remains in backend/app/ unchanged.
"""
import sys
from pathlib import Path

# Add backend directory to Python path so existing imports work
# Example: from app.config import get_settings → finds backend/app/config.py
backend_path = Path(__file__).resolve().parent / "backend"
sys.path.insert(0, str(backend_path))

# Import the FastAPI application instance from backend/app/main.py
# Vercel will detect this 'app' variable and deploy it as a serverless function
from app.main import app

# Export 'app' - this is what Vercel looks for
__all__ = ["app"]
