# image-data-extracter

Python library (and optional API) that extracts metadata from an image file.

Naming:
- Python package name: `nb-image-data-extractor`
- Import/module name: `image_data_extractor`

## Features
- Basic metadata: format, dimensions, mode, file size, hashes
- EXIF metadata (when present), including GPS and orientation
- Optional ICC profile (base64, opt-in)
- CLI: print JSON metadata for a local file
- Optional FastAPI server: upload an image and get metadata back (includes a simple Web UI)

## Requirements
- Python 3.10+

## Install (from source)
```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -U pip

# Library only
python3 -m pip install -e .

# API server + Web UI (optional)
python3 -m pip install -e ".[api]"
```

## Library usage
```python
from image_data_extractor import extract_metadata

metadata = extract_metadata("path/to/image.jpg")
print(metadata["image"]["width"], metadata["image"]["height"])
```

## CLI usage
```bash
# If installed (recommended)
imeta path/to/image.jpg --pretty

# Or run as a module
python3 -m image_data_extractor path/to/image.jpg --pretty
```

## API usage (optional)
```bash
python3 -m pip install -e ".[api]"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Endpoints:
- `GET /health` → `{"status":"ok"}`
- `POST /metadata` → multipart upload + JSON response
- `GET /` → Web UI (when `app/static/` exists)

POST a multipart upload:
```bash
curl -s \
  -F "file=@path/to/image.jpg" \
  "http://127.0.0.1:8000/metadata?pretty=1&include_exif=1&include_icc=0&compute_hashes=1"
```

## Web UI (optional)
When the API is running, open:
- `http://127.0.0.1:8000/` (upload UI)
- `http://127.0.0.1:8000/docs` (Swagger)

## Docker (API + Web UI)
```bash
docker build -t nb-image-data-extractor .
docker run --rm -p 8000:8000 nb-image-data-extractor
```

Then open:
- `http://127.0.0.1:8000/`
- `http://127.0.0.1:8000/docs`

Run the CLI inside Docker (example):
```bash
docker build -t nb-image-data-extractor .
docker run --rm -v "$PWD:/work" -w /work nb-image-data-extractor imeta sample.png --pretty
```

## Development
```bash
python3 -m pip install -e ".[dev,api]"
pytest -q
```
