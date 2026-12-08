"""Persist normalized photos.

Revision ID: 6831a3be1234
Revises: c2a31a3784ca
"""

import sqlalchemy as sa
from alembic import op

revision = "6831a3be1234"
down_revision = "c2a31a3784ca"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "product_photos",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("owner_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
    )
    op.create_index("ix_product_photos_owner_id", "product_photos", ["owner_id"])


def downgrade():
    op.drop_index("ix_product_photos_owner_id", table_name="product_photos")
    op.drop_table("product_photos")
