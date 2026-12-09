"""add event image

Revision ID: 20261209_event_image
Revises: f23a8c1d9e40
Create Date: 2026-12-09 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261209_event_image"
down_revision: Union[str, Sequence[str], None] = ("f23a8c1d9e40", "a6c91e24f087")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("events", sa.Column("image_url", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("events", "image_url")
