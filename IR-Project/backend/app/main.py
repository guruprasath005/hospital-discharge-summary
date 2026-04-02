from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
import logging
from app.core.config import settings
from app.core.database import get_db, init_db, check_db_connection
from app.api import documents, search
from app.utils.logger import setup_logging

# Setup logging
setup_logging()
logger = logging.getLogger(__name__)


# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG,
    description="Document Search Engine with TF-IDF and cosine similarity",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """
    Initialize application on startup.
    """
    logger.info("Starting application...")

    try:
        # Check database connection and create tables if needed
        db_connected = await check_db_connection()
        if not db_connected:
            logger.warning("Database connection check failed. Application may not work correctly.")
        else:
            logger.info("Database connection successful")
            await init_db()

        # Try to load existing indices (uses shared services)
        from app.core.services import document_service

        try:
            await document_service.load_indices()
            logger.info("Loaded existing search indices")
        except Exception as e:
            logger.info(f"No existing indices found: {e}")

        logger.info(f"Application started successfully: {settings.APP_NAME} v{settings.APP_VERSION}")

    except Exception as e:
        logger.error(f"Startup error: {e}")
        # Don't fail startup, just log the error


@app.on_event("shutdown")
async def shutdown_event():
    """
    Cleanup on shutdown.
    """
    logger.info("Shutting down application...")

    try:
        from app.core.database import close_db
        await close_db()
        logger.info("Database connections closed")
    except Exception as e:
        logger.error(f"Shutdown error: {e}")


@app.get("/", tags=["root"])
async def root():
    """
    Root endpoint with API information.
    """
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "description": "Document Search Engine with TF-IDF and cosine similarity",
        "api_version": "1.0.0",
        "endpoints": {
            "docs": "/docs",
            "redoc": "/redoc",
            "api": settings.API_PREFIX,
        },
        "health": "/health",
        "status": "running",
    }


@app.get("/health", tags=["health"])
async def health_check():
    """
    Health check endpoint.
    """
    try:
        db_status = "connected" if await check_db_connection() else "disconnected"

        # Get search services health (uses shared services)
        from app.core.services import search_service

        search_stats = search_service.get_statistics()

        return {
            "status": "healthy",
            "database": db_status,
            "index": {
                "is_fitted": search_stats['tfidf_fitted'],
                "document_count": search_stats['document_count'],
                "vocabulary_size": search_stats['vocabulary_size'],
                "index_size": search_stats.get('index_size', {}),
                "top_k": search_stats['top_k'],
                "min_score": search_stats['min_score'],
            },
            "configuration": {
                "app_name": settings.APP_NAME,
                "version": settings.APP_VERSION,
                "api_prefix": settings.API_PREFIX,
                "debug": settings.DEBUG,
            }
        }

    except Exception as e:
        logger.error(f"Health check error: {e}")
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "error": str(e),
            }
        )


@app.get("/config", tags=["config"])
async def get_config():
    """
    Get public configuration.
    """
    return {
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "api_prefix": settings.API_PREFIX,
        "search": {
            "max_documents": settings.MAX_DOCUMENTS,
            "min_document_frequency": settings.MIN_DOCUMENT_FREQUENCY,
            "max_document_frequency": settings.MAX_DOCUMENT_FREQUENCY,
            "ngram_range": settings.N_GRAM_RANGE,
            "top_k_results": settings.TOP_K_RESULTS,
        },
        "upload": {
            "max_file_size_mb": settings.MAX_FILE_SIZE / (1024 * 1024),
            "allowed_extensions": settings.ALLOWED_EXTENSIONS,
            "upload_directory": settings.UPLOAD_DIRECTORY,
        },
        "nlp": {
            "use_lemmatization": settings.USE_LEMMATIZATION,
            "use_spacy": settings.USE_SPACY,
        },
    }


# Include API routers
app.include_router(documents.router, prefix=settings.API_PREFIX)
app.include_router(search.router, prefix=settings.API_PREFIX)


# Exception handlers
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """
    Global exception handler.
    """
    logger.error(f"Unhandled exception: {type(exc).__name__}: {exc}")

    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": str(exc),
            "type": type(exc).__name__,
        }
    )


@app.exception_handler(404)
async def not_found_handler(request, exc):
    """
    404 Not Found exception handler.
    """
    return JSONResponse(
        status_code=404,
        content={
            "error": "Not found",
            "detail": "The requested resource was not found",
        }
    )


@app.exception_handler(422)
async def validation_exception_handler(request, exc):
    """
    Validation error handler.
    """
    return JSONResponse(
        status_code=422,
        content={
            "error": "Validation error",
            "detail": exc.errors(),
        }
    )


if __name__ == "__main__":
    import uvicorn

    logger.info("Starting development server...")
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        log_level="info",
    )
