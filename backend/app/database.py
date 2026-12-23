from typing import Any
from uuid import uuid4
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.config import settings

engine_kwargs = {
    "echo": settings.DEBUG,
    "pool_pre_ping": True,
}


def _unique_prepared_statement_name() -> str:
    return f"__asyncpg_{uuid4().hex}__"


def build_engine_options(database_url: str) -> dict[str, Any]:
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif database_url.startswith("postgresql+psycopg2://"):
        database_url = database_url.replace("postgresql+psycopg2://", "postgresql+asyncpg://", 1)

    connect_args: dict[str, Any] = {}
    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    else:
        # Supabase / PgBouncer run in "transaction" pool mode, where one app connection can be
        # served by different server connections. asyncpg's sequential prepared-statement names
        # ("__asyncpg_stmt_1__", ...) then collide or vanish, causing intermittent
        # "prepared statement ... does not exist" errors. Disable both statement caches and give
        # every prepared statement a unique name, as recommended by SQLAlchemy for PgBouncer.
        connect_args = {
            "statement_cache_size": 0,
            "prepared_statement_cache_size": 0,
            "prepared_statement_name_func": _unique_prepared_statement_name,
        }
        parsed = urlsplit(database_url)
        query_params = dict(parse_qsl(parsed.query, keep_blank_values=True))

        if "sslmode" in query_params:
            query_params["ssl"] = query_params.pop("sslmode")

        host = parsed.hostname or ""
        is_pooler_like = any(marker in host for marker in ("pooler", "pgbouncer", "render.com"))

        if "ssl" in query_params:
            ssl_value = query_params.pop("ssl")
            if isinstance(ssl_value, str) and ssl_value.lower() in {"true", "1", "yes"}:
                connect_args["ssl"] = True
            elif isinstance(ssl_value, str) and ssl_value.lower() in {"false", "0", "no", "disable"}:
                connect_args["ssl"] = False
            else:
                connect_args["ssl"] = ssl_value
        elif host and (
            host.endswith("supabase.co") or host.endswith("supabase.com") or host.endswith(".pooler.supabase.com") or is_pooler_like
        ):
            connect_args["ssl"] = "require"

        database_url = urlunsplit((parsed.scheme, parsed.netloc, parsed.path, urlencode(query_params), parsed.fragment))

    return {"database_url": database_url, "connect_args": connect_args}


engine_options = build_engine_options(settings.DATABASE_URL)
engine_kwargs_for_creation = dict(engine_kwargs)
if not settings.DATABASE_URL.startswith("sqlite"):
    engine_kwargs_for_creation.update({"pool_size": 10, "max_overflow": 20})
engine = create_async_engine(
    engine_options["database_url"],
    **engine_kwargs_for_creation,
    connect_args=engine_options["connect_args"],
)

sync_database_url = settings.DATABASE_URL
if sync_database_url.startswith("sqlite+aiosqlite://"):
    sync_database_url = sync_database_url.replace("sqlite+aiosqlite://", "sqlite://", 1)
elif sync_database_url.startswith("postgresql+asyncpg://"):
    sync_database_url = sync_database_url.replace("postgresql+asyncpg://", "postgresql+psycopg2://", 1)
elif sync_database_url.startswith("postgresql://"):
    sync_database_url = sync_database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

sync_engine = create_engine(sync_database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=sync_engine, autoflush=False, expire_on_commit=False)

AsyncSessionLocal = async_sessionmaker(
    engine,
    expire_on_commit=False,
    class_=AsyncSession,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
