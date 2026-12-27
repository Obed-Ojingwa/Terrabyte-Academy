"""add optional course association to events

Revision ID: 20261227_event_course_id
Revises: 20261211_blog_images
Create Date: 2026-12-27 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "20261227_event_course_id"
down_revision: Union[str, Sequence[str], None] = "20261211_blog_images"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "events",
        sa.Column("course_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_events_course_id_courses",
        "events",
        "courses",
        ["course_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    op.drop_constraint("fk_events_course_id_courses", "events", type_="foreignkey")
    op.drop_column("events", "course_id")
