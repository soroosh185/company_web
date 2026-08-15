"""initial schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-01-01 00:00:00
"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(150), nullable=True),
        sa.Column("role", sa.String(30), nullable=False, server_default="company"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "companies",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("slug", sa.String(220), nullable=False),
        sa.Column("logo", sa.String(500), nullable=True),
        sa.Column("cover", sa.String(500), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("website", sa.String(255), nullable=True),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("phone", sa.String(50), nullable=True),
        sa.Column("country", sa.String(100), nullable=True),
        sa.Column("city", sa.String(100), nullable=True),
        sa.Column("address", sa.String(500), nullable=True),
        sa.Column("booth_number", sa.String(50), nullable=True),
        sa.Column("social_links", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column("founded_year", sa.Integer(), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_companies_user_id", "companies", ["user_id"], unique=True)
    op.create_index("ix_companies_name", "companies", ["name"], unique=True)
    op.create_index("ix_companies_slug", "companies", ["slug"], unique=True)
    op.create_index("ix_companies_country", "companies", ["country"])
    op.create_index("ix_companies_booth_number", "companies", ["booth_number"])
    op.create_foreign_key(
        "fk_companies_user_id_users", "companies", "users",
        ["user_id"], ["id"], ondelete="CASCADE",
    )

    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("slug", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("icon", sa.String(50), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_categories_name", "categories", ["name"], unique=True)
    op.create_index("ix_categories_slug", "categories", ["slug"], unique=True)
    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("company_id", sa.Integer(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=True),
        sa.Column("title", sa.String(250), nullable=False),
        sa.Column("slug", sa.String(280), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("brand", sa.String(150), nullable=True),
        sa.Column("model", sa.String(150), nullable=True),
        sa.Column("specifications", postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column("main_image", sa.String(500), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_products_company_id", "products", ["company_id"])
    op.create_index("ix_products_category_id", "products", ["category_id"])
    op.create_index("ix_products_title", "products", ["title"])
    op.create_index("ix_products_brand", "products", ["brand"])
    op.create_index("uq_products_slug", "products", ["slug"], unique=True)
    op.create_foreign_key(
        "fk_products_company_id_companies", "products", "companies",
        ["company_id"], ["id"], ondelete="CASCADE",
    )
    op.create_foreign_key(
        "fk_products_category_id_categories", "products", "categories",
        ["category_id"], ["id"], ondelete="SET NULL",
    )

    op.create_table(
        "product_images",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("url", sa.String(500), nullable=False),
        sa.Column("alt_text", sa.String(300), nullable=True),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_product_images_product_id", "product_images", ["product_id"])
    op.create_foreign_key(
        "fk_product_images_product_id_products", "product_images", "products",
        ["product_id"], ["id"], ondelete="CASCADE",
    )

    op.create_table(
        "product_videos",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("url", sa.String(500), nullable=False),
        sa.Column("title", sa.String(200), nullable=True),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_product_videos_product_id", "product_videos", ["product_id"])
    op.create_foreign_key(
        "fk_product_videos_product_id_products", "product_videos", "products",
        ["product_id"], ["id"], ondelete="CASCADE",
    )
    op.create_table(
        "product_files",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("file_type", sa.String(20), nullable=False, server_default="catalog"),
        sa.Column("file_url", sa.String(500), nullable=False),
        sa.Column("file_name", sa.String(255), nullable=True),
        sa.Column("file_size", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_product_files_product_id", "product_files", ["product_id"])
    op.create_foreign_key(
        "fk_product_files_product_id_products", "product_files", "products",
        ["product_id"], ["id"], ondelete="CASCADE",
    )

    op.create_table(
        "password_reset_tokens",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_password_reset_tokens_user_id", "password_reset_tokens", ["user_id"])
    op.create_index(
        "uq_password_reset_tokens_token_hash", "password_reset_tokens",
        ["token_hash"], unique=True,
    )
    op.create_foreign_key(
        "fk_password_reset_tokens_user_id_users", "password_reset_tokens", "users",
        ["user_id"], ["id"], ondelete="CASCADE",
    )

    op.create_table(
        "refresh_tokens",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("jti", sa.String(32), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("user_agent", sa.String(255), nullable=True),
        sa.Column("ip_address", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_refresh_tokens_user_id", "refresh_tokens", ["user_id"])
    op.create_index("uq_refresh_tokens_jti", "refresh_tokens", ["jti"], unique=True)
    op.create_index(
        "uq_refresh_tokens_token_hash", "refresh_tokens",
        ["token_hash"], unique=True,
    )
    op.create_foreign_key(
        "fk_refresh_tokens_user_id_users", "refresh_tokens", "users",
        ["user_id"], ["id"], ondelete="CASCADE",
    )
    op.execute(
        "CREATE INDEX ix_companies_name_trgm ON companies USING gin (name gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_companies_country_trgm ON companies USING gin (country gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_companies_city_trgm ON companies USING gin (city gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_companies_booth_trgm ON companies USING gin (booth_number gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_companies_description_trgm ON companies USING gin (description gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_products_title_trgm ON products USING gin (title gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_products_brand_trgm ON products USING gin (brand gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_products_model_trgm ON products USING gin (model gin_trgm_ops)"
    )
    op.execute(
        "CREATE INDEX ix_products_description_trgm ON products USING gin (description gin_trgm_ops)"
    )


def downgrade() -> None:
    for index in [
        "ix_products_description_trgm",
        "ix_products_model_trgm",
        "ix_products_brand_trgm",
        "ix_products_title_trgm",
        "ix_companies_description_trgm",
        "ix_companies_booth_trgm",
        "ix_companies_city_trgm",
        "ix_companies_country_trgm",
        "ix_companies_name_trgm",
    ]:
        op.drop_index(index)

    op.drop_table("refresh_tokens")
    op.drop_table("password_reset_tokens")
    op.drop_table("product_files")
    op.drop_table("product_videos")
    op.drop_table("product_images")
    op.drop_table("products")
    op.drop_table("categories")
    op.drop_table("companies")
    op.drop_table("users")
    op.execute("DROP EXTENSION IF EXISTS pg_trgm")