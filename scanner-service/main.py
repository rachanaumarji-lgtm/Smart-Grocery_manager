
from fastapi import FastAPI, UploadFile, File, HTTPException

app = FastAPI(
    title="Smart Grocery Scanner",
    version="1.0.0",
)

MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}

BARCODE_DATABASE = {
    "2000000000015": {
        "name": "Milk",
        "brand": "Sample Dairy",
        "defaultUnit": "LITER",
    },
    "2000000000022": {
        "name": "Rice",
        "brand": "Sample Foods",
        "defaultUnit": "KILOGRAM",
    },
}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "grocery-scanner",
        "mode": "stub",
    }


@app.post("/ocr/receipt")
async def scan_receipt(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported image type",
        )

    contents = await file.read(MAX_FILE_SIZE + 1)
    await file.close()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Empty file",
        )

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File exceeds 5 MB limit",
        )

    return {
        "mode": "stub",
        "requiresReview": True,
        "storeName": "Sample Grocery Store",
        "currency": "INR",
        "items": [
            {
                "name": "Milk",
                "quantity": 2,
                "unit": "LITER",
                "totalPrice": 112,
                "expiryDate": None,
            },
            {
                "name": "Rice",
                "quantity": 5,
                "unit": "KILOGRAM",
                "totalPrice": 350,
                "expiryDate": None,
            },
        ],
        "totalAmount": 462,
    }


@app.get("/barcode/{code}")
def lookup_barcode(code: str):
    product = BARCODE_DATABASE.get(code)

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Barcode not found",
        )

    return {
        "mode": "stub",
        "barcode": code,
        **product,
    }
