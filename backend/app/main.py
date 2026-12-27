from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from app.config import database_path
from app.db import make_engine, migrate
from app.errors import add_error_handlers
from app.features.activities import router as activities
from app.features.contacts import router as contacts
from app.features.dashboard import router as dashboard
from app.features.deals import router as deals
from app.features.organizations import router as organizations
from app.seed import seed


def create_app(path: Path | None = None) -> FastAPI:
    path = path or database_path()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # Apply new migrations, and add the sample data to a brand new database.
        migrate(path, on_new=seed)
        app.state.engine = make_engine(path)
        yield
        app.state.engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    add_error_handlers(app)
    app.include_router(organizations.router)
    app.include_router(contacts.router)
    app.include_router(deals.router)
    app.include_router(activities.router)
    app.include_router(dashboard.router)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
