"""add exam instructions and configurable pass scores

Revision ID: f23a8c1d9e40
Revises: c4a7f1832b90
Create Date: 2026-12-06 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f23a8c1d9e40"
down_revision: Union[str, None] = "c4a7f1832b90"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "exams",
        sa.Column("instructions", sa.Text(), server_default="", nullable=False),
    )
    op.drop_constraint("ck_exams_pass_score", "exams", type_="check")
    op.create_check_constraint(
        "ck_exams_pass_score_range",
        "exams",
        "pass_score BETWEEN 0 AND 100",
    )


def downgrade() -> None:
    op.execute(sa.text("UPDATE exams SET pass_score = 40 WHERE pass_score <> 40"))
    op.drop_constraint("ck_exams_pass_score_range", "exams", type_="check")
    op.create_check_constraint("ck_exams_pass_score", "exams", "pass_score = 40")
    op.drop_column("exams", "instructions")
