"""Media upload endpoints.

Security: content-type whitelist, extension consistency check,
size caps (10 MB images / 200 MB videos / 50 MB PDFs), randomized
storage names — see app/services/media.py.
"""
from __future__ import annotations

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.dependencies.auth import CurrentUser
from app.services.media import detect_kind, save_upload

router = APIRouter(prefix="/media", tags=["media"])


def _accept(file: UploadFile, kind: str) -> dict:
    if detect_kind(file) != kind:
        raise HTTPException(
            status_code=415,
            detail=f"Expected a {kind} file. Detected type is not allowed here.",
        )
    return save_upload(file, kind)


@router.post("/image", response_model=dict)
async def upload_image(user: CurrentUser, file: UploadFile = File(...)) -> dict:
    return _accept(file, "image")


@router.post("/video", response_model=dict)
async def upload_video(user: CurrentUser, file: UploadFile = File(...)) -> dict:
    return _accept(file, "video")


@router.post("/doc", response_model=dict)
async def upload_doc(user: CurrentUser, file: UploadFile = File(...)) -> dict:
    return _accept(file, "doc")