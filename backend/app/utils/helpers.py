"""Generic helpers: slugification, pagination computation."""
from __future__ import annotations

import re
import unicodedata

NON_ASCII = re.compile(r"[^a-z0-9]+")


def slugify(value: str, *, max_length: int = 220) -> str:
    """Convert arbitrary text into a URL-safe slug (ASCII kebab-case)."""
    text = unicodedata.normalize("NFKD", value)
    text = text.encode("ascii", "ignore").decode("ascii")
    text = text.lower()
    text = NON_ASCII.sub("-", text).strip("-")
    if not text:
        text = "item"
    return text[:max_length].rstrip("-")


def compute_pages(total: int, page_size: int) -> int:
    return (total + page_size - 1) // page_size if page_size else 0