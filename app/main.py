from __future__ import annotations

import json
from pathlib import Path
from io import BytesIO
from typing import Any

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles

from image_data_extractor import extract_metadata


app = FastAPI(title="Image Metadata Extractor", version="0.1.0")

MAX_BYTES_DEFAULT = 20 * 1024 * 1024
_HERE = Path(__file__).resolve().parent
_STATIC_DIR = _HERE / "static"

if _STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(_STATIC_DIR)), name="static")


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    index_path = _STATIC_DIR / "index.html"
    return FileResponse(str(index_path))


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/metadata")
async def metadata(
    file: UploadFile = File(...),
    include_exif: bool = Query(True),
    include_icc: bool = Query(False),
    compute_hashes: bool = Query(True),
    max_bytes: int = Query(MAX_BYTES_DEFAULT, ge=1, le=100 * 1024 * 1024),
    pretty: bool = Query(False),
) -> Any:
    data = await file.read()
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail=f"File too large (>{max_bytes} bytes).")

    try:
        result = extract_metadata(
            BytesIO(data),
            filename=file.filename,
            include_exif=include_exif,
            include_icc=include_icc,
            compute_hashes=compute_hashes,
        )
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if pretty:
        return PlainTextResponse(
            content=json.dumps(result, indent=2, sort_keys=True),
            media_type="application/json",
        )
    return result
