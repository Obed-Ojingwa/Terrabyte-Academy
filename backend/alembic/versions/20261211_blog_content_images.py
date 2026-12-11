"""add supporting images to blog posts

Revision ID: 20261211_blog_images
Revises: 20261209_event_image
Create Date: 2026-12-11 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261211_blog_images"
down_revision: Union[str, Sequence[str], None] = "20261209_event_image"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "blog_posts",
        sa.Column(
            "content_images",
            sa.JSON(),
            nullable=False,
            server_default=sa.text("'[]'"),
        ),
    )
    op.alter_column("blog_posts", "content_images", server_default=None)


def downgrade() -> None:
    op.drop_column("blog_posts", "content_images")
