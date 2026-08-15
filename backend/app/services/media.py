"""File-upload validation and secure persistence.

Security rules enforced here:
  * whitelist of content types + extensions per media kind
  * maximum size per media kind
  * randomized filenames (never trust the client-provided filename)
  * files are stored under uploads/<kind>/<year>/<month>/
"""
from __future__ import annotations

import os
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
ALLOWED_VIDEO_TYPES = {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/webm": ".webm",
}
ALLOWED_DOC_TYPES = {"application/pdf": ".pdf"}

ALLOWED_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".mp4",
    ".mov",
    ".webm",
    ".pdf",
}

MAX_SIZES = {
    "image": settings.max_image_size_mb * 1024 * 1024,
    "video": settings.max_video_size_mb * 1024 * 1024,
    "doc": settings.max_doc_size_mb * 1024 * 1024,
}

_EXT_FROM_CONTENT_TYPE_RE = re.compile(r"\.([a-z0-9]+)$", re.IGNORECASE)


def detect_kind(file: UploadFile) -> str:
    content_type = (file.content_type or "").lower()
    if content_type in ALLOWED_IMAGE_TYPES:
        return "image"
    if content_type in ALLOWED_VIDEO_TYPES:
        return "video"
    if content_type in ALLOWED_DOC_TYPES:
        return "doc"
    raise HTTPException(
        status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        detail=(
            "Unsupported file type. Allowed: JPEG, PNG, WEBP, "
            "MP4, MOV, WebM, PDF."
        ),
    )


def _safe_original_name(name: str) -> str:
    """Strip path separators and control chars from the original filename."""
    name = os.path.basename(name or "file").strip().replace("\x00", "")
    name = re.sub(r"[^\w.\- ]+", "_", name)
    return name[:120] or "file"


def save_upload(file: UploadFile, kind: str) -> dict[str, object]:
    """Validate + persist the upload, return {url, file_name, file_size}.

    `kind` must be one of image | video | doc.
    """
    if kind not in MAX_SIZES:
        raise HTTPException(400, "Invalid upload kind.")

    content_type = (file.content_type or "").lower()
    ext = None
    if content_type in ALLOWED_IMAGE_TYPES:
        ext = ALLOWED_IMAGE_TYPES[content_type]
    elif content_type in ALLOWED_VIDEO_TYPES:
        ext = ALLOWED_VIDEO_TYPES[content_type]
    elif content_type in ALLOWED_DOC_TYPES:
        ext = ALLOWED_DOC_TYPES[content_type]
    if ext is None:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Unsupported media type."
        )

    # Filename sanity: extension must match the declared content type too.
    original = _safe_original_name(file.filename or "")
    if original and not original.lower().endswith(ext):
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "File extension does not match its content type.",
        )

    max_bytes = MAX_SIZES[kind]

    # Read in chunks so we can cap the size without buffering everything.
    chunk_size = 1024 * 1024
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = file.file.read(chunk_size)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds the {MAX_SIZES[kind] // (1024 * 1024)} MB limit for {kind}s.",
            )
        chunks.append(chunk)

    now = datetime.now(timezone.utc)
    rel_dir = Path("uploads") / kind / str(now.year) / f"{now.month:02d}"
    abs_dir = settings.upload_dir / kind / str(now.year) / f"{now.month:02d}"
    abs_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"{uuid.uuid4().hex}{ext}"
    abs_path = abs_dir / stored_name
    with abs_path.open("wb") as fh:
        for chunk in chunks:
            fh.write(chunk)

    return {
        "url": f"/{rel_dir.as_posix()}/{stored_name}",
        "file_name": original or stored_name,
        "file_size": total,
    }