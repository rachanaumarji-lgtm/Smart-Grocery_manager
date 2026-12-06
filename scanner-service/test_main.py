from fastapi.testclient import TestClient
from main import app
import base64

client = TestClient(app)

PNG_IMAGE = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"
    "CAQAAAC1HAwCAAAAC0lEQVR42mP8"
    "/x8AAwMCAO+aH1sAAAAASUVORK5CYII="
)


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_milk_barcode():
    response = client.get(
        "/barcode/2000000000015"
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Milk"


def test_rice_barcode():
    response = client.get(
        "/barcode/2000000000022"
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Rice"


def test_unknown_barcode():
    response = client.get(
        "/barcode/9999999999999"
    )

    assert response.status_code == 404


def test_receipt_scan():
    response = client.post(
        "/ocr/receipt",
        files={
            "file": (
                "receipt.png",
                PNG_IMAGE,
                "image/png"
            )
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["mode"] == "stub"
    assert data["requiresReview"] is True
    assert len(data["items"]) == 2


def test_invalid_file_type():
    response = client.post(
        "/ocr/receipt",
        files={
            "file": (
                "receipt.txt",
                b"invalid file",
                "text/plain"
            )
        }
    )

    assert response.status_code == 415


def test_empty_file():
    response = client.post(
        "/ocr/receipt",
        files={
            "file": (
                "empty.png",
                b"",
                "image/png"
            )
        }
    )

    assert response.status_code == 400


def test_large_file():
    response = client.post(
        "/ocr/receipt",
        files={
            "file": (
                "large.png",
                b"x" * (5 * 1024 * 1024 + 1),
                "image/png"
            )
        }
    )

    assert response.status_code == 413