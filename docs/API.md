# Smart Grocery Manager API Reference

## Base URL

http://localhost:4000/api

## Authentication

Protected endpoints require:

```http
Authorization: Bearer <accessToken>
```

Household endpoints require membership in the
specified household.

## Authentication Endpoints

| Method | Endpoint |
|---|---|
| POST | /auth/register |
| POST | /auth/login |
| GET | /auth/me |

### Register

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "ExamplePassword123!"
}
```

### Login

```json
{
  "email": "user@example.com",
  "password": "ExamplePassword123!"
}
```

The login response contains an access token.

## Household Endpoints

| Method | Endpoint |
|---|---|
| POST | /households |
| GET | /households |
| GET | /households/:id |
| POST | /households/:id/invite |
| GET | /households/:id/members |

## Inventory Endpoints

| Method | Endpoint |
|---|---|
| POST | /households/:id/items |
| GET | /households/:id/items |
| PATCH | /households/:id/items/:itemId |
| POST | /households/:id/lots |
| GET | /households/:id/lots |
| GET | /households/:id/inventory |
| POST | /households/:id/items/:itemId/consume |

## Grocery List Endpoints

| Method | Endpoint |
|---|---|
| POST | /households/:id/grocery-lists |
| GET | /households/:id/grocery-lists |
| GET | /households/:id/grocery-lists/:listId |
| POST | /households/:id/grocery-lists/:listId/items |
| PATCH | /households/:id/grocery-lists/:listId/items/:entryId/check |
| DELETE | /households/:id/grocery-lists/:listId/items/:entryId |

## Suggestions

| Method | Endpoint |
|---|---|
| GET | /households/:id/suggestions |
| GET | /households/:id/suggestions/low-stock |
| GET | /households/:id/suggestions/expiry?days=7 |

## Recipes

| Method | Endpoint |
|---|---|
| POST | /households/:id/recipes |
| GET | /households/:id/recipes |
| GET | /households/:id/recipes/:recipeId |
| GET | /households/:id/recipes/:recipeId/availability |
| POST | /households/:id/recipes/:recipeId/add-to-list |

## Receipt and Barcode

| Method | Endpoint |
|---|---|
| GET | /scanner/health |
| POST | /households/:id/receipts/scan |
| POST | /households/:id/receipts/import |
| GET | /households/:id/barcode/:code |

Receipt scan accepts multipart form data with
a field named `file`.

The maximum supported upload size is 5 MB.

Receipt import uses an import key to prevent
duplicate processing.

## Price History

| Method | Endpoint |
|---|---|
| GET | /households/:id/items/:itemId/prices |

The response includes:

- Item name
- Comparison unit
- Currency
- Purchase history
- Minimum unit price
- Maximum unit price
- Average unit price
- Latest unit price

Statistics use comparable records among the latest
100 purchases.

## Daily Digests

| Method | Endpoint |
|---|---|
| GET | /households/:id/digests/latest |
| GET | /households/:id/digests |
| POST | /households/:id/digests/run |
| GET | /households/:id/digests/jobs/:jobId |

## Scanner Service

Base URL: http://localhost:8000

| Method | Endpoint |
|---|---|
| GET | /health |
| POST | /ocr/receipt |
| GET | /barcode/:code |

## Common Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Access denied |
| 404 | Resource not found |
| 409 | Conflict |
| 413 | Upload too large |
| 415 | Unsupported file type |
| 429 | Too many requests |
| 503 | Service unavailable |