"""Aggregate all API routes under one router (mounted at /api)."""

from fastapi import APIRouter

from app.api import routes_health, routes_itinerary, routes_weather

api_router = APIRouter()
api_router.include_router(routes_health.router, tags=["system"])
api_router.include_router(routes_itinerary.router, tags=["itinerary"])
api_router.include_router(routes_weather.router, tags=["weather"])
