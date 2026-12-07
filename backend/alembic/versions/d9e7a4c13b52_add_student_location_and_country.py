"""add student location and country

Revision ID: d9e7a4c13b52
Revises: f23a8c1d9e40
Create Date: 2026-12-07 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d9e7a4c13b52"
down_revision: Union[str, None] = "f23a8c1d9e40"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("location", sa.String(length=150), nullable=True))
    op.add_column("users", sa.Column("country", sa.String(length=100), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "country")
    op.drop_column("users", "location")
