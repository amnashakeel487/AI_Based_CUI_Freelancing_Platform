"""
Vercel serverless function entrypoint for FastAPI backend.

This file serves as the bridge between Vercel's serverless runtime
and your existing FastAPI application in backend/app/main.py.

Vercel requires the handler to be in /api directory for Python apps.
The Mangum adapter converts ASGI (FastAPI) to work with AWS Lambda/Vercel.
"""
import sys
from pathlib import Path

# Add backend directory to Python path so imports work correctly
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

# Import the existing FastAPI app
from app.main import app

# Mangum adapter for serverless ASGI
from mangum import Mangum

# Vercel serverless handler
handler = Mangum(app, lifespan="off")
