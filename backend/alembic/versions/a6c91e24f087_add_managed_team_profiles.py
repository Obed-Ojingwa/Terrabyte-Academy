"""add managed team profiles

Revision ID: a6c91e24f087
Revises: d9e7a4c13b52
Create Date: 2026-12-08 00:00:00.000000

"""
from typing import Sequence, Union
from uuid import UUID

from alembic import op
import sqlalchemy as sa


revision: str = "a6c91e24f087"
down_revision: Union[str, None] = "d9e7a4c13b52"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "team_members",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("role", sa.String(length=150), nullable=False),
        sa.Column("department", sa.String(length=100), nullable=False),
        sa.Column("details", sa.Text(), server_default="", nullable=False),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("position", sa.Integer(), server_default="0", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    team_members = sa.table(
        "team_members",
        sa.column("id", sa.UUID()),
        sa.column("name", sa.String()),
        sa.column("role", sa.String()),
        sa.column("department", sa.String()),
        sa.column("details", sa.Text()),
        sa.column("position", sa.Integer()),
        sa.column("is_active", sa.Boolean()),
    )
    op.bulk_insert(
        team_members,
        [
            {
                "id": UUID("a6c91e24-f087-4f12-8d35-000000000001"),
                "name": "Dr. Akinwale Obi",
                "role": "Chief Executive Officer",
                "department": "Leadership",
                "details": "15+ years in tech education. Former Google Africa engineer.",
                "position": 0,
                "is_active": True,
            },
            {
                "id": UUID("a6c91e24-f087-4f12-8d35-000000000002"),
                "name": "Ngozi Adeleke",
                "role": "Head of Curriculum",
                "department": "Curriculum",
                "details": "Ex-Microsoft. Designed award-winning tech programmes across Africa.",
                "position": 1,
                "is_active": True,
            },
            {
                "id": UUID("a6c91e24-f087-4f12-8d35-000000000003"),
                "name": "Tunde Fashola",
                "role": "Lead Instructor — Cybersecurity",
                "department": "Instruction",
                "details": "Certified CISSP. 10 years in enterprise security consulting.",
                "position": 2,
                "is_active": True,
            },
            {
                "id": UUID("a6c91e24-f087-4f12-8d35-000000000004"),
                "name": "Amaka Okonkwo",
                "role": "Student Success Manager",
                "department": "Student Success",
                "details": "Passionate about helping students land their first tech role.",
                "position": 3,
                "is_active": True,
            },
        ],
    )


def downgrade() -> None:
    op.drop_table("team_members")
