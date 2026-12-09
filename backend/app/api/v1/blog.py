from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from app.database import get_db
from app.api.deps import get_current_user, require_admin
from app.models.blog import BlogPost
from app.schemas.content import BlogPostCreate, BlogPostResponse, BlogPostUpdate
from app.core.cache import TTLCache

router = APIRouter(prefix="/blog", tags=["Blog"])
_blog_cache = TTLCache(ttl_seconds=60)


@router.get("/", response_model=list[BlogPostResponse])
async def list_posts(db: AsyncSession = Depends(get_db)):
    cached = _blog_cache.get("blog:list")
    if cached is not None:
        return cached
    result = await db.execute(select(BlogPost).options(joinedload(BlogPost.author)).where(BlogPost.is_published == True).order_by(BlogPost.published_at.desc()))
    posts = result.scalars().all()
    _blog_cache.set("blog:list", posts)
    return posts


@router.get("/manage", response_model=list[BlogPostResponse])
async def list_posts_for_management(
    current_user=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BlogPost)
        .options(joinedload(BlogPost.author))
        .order_by(BlogPost.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{slug}", response_model=BlogPostResponse)
async def get_post(slug: str, db: AsyncSession = Depends(get_db)):
    cached = _blog_cache.get(f"blog:{slug}")
    if cached is not None:
        return cached
    result = await db.execute(
        select(BlogPost)
        .options(joinedload(BlogPost.author))
        .where(BlogPost.slug == slug, BlogPost.is_published.is_(True))
    )
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    _blog_cache.set(f"blog:{slug}", post)
    return post


@router.post("/", response_model=BlogPostResponse, status_code=201)
async def create_post(payload: BlogPostCreate, current_user=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(BlogPost.id).where(BlogPost.slug == payload.slug))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(status_code=409, detail="A blog post with this URL slug already exists")

    post = BlogPost(
        **payload.model_dump(),
        author_id=current_user.id,
        published_at=datetime.utcnow() if payload.is_published else None,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)
    _blog_cache.clear()
    return post


@router.put("/{slug}", response_model=BlogPostResponse)
async def update_post(slug: str, payload: BlogPostUpdate, current_user=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BlogPost).where(BlogPost.slug == slug))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    updates = payload.model_dump(exclude_unset=True)
    next_slug = updates.get("slug", post.slug)
    if next_slug != post.slug:
        existing = await db.execute(
            select(BlogPost.id).where(BlogPost.slug == next_slug, BlogPost.id != post.id)
        )
        if existing.scalar_one_or_none() is not None:
            raise HTTPException(status_code=409, detail="A blog post with this URL slug already exists")
    for field, value in updates.items():
        setattr(post, field, value)
    if post.is_published and post.published_at is None:
        post.published_at = datetime.utcnow()
    elif not post.is_published:
        post.published_at = None
    await db.commit()
    await db.refresh(post)
    _blog_cache.clear()
    return post


@router.delete("/{slug}", status_code=204)
async def delete_post(slug: str, current_user=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BlogPost).where(BlogPost.slug == slug))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    await db.delete(post)
    await db.commit()
    _blog_cache.clear()
