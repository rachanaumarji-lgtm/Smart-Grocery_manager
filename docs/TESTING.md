# Testing Guide

## Automated Tests

### Backend

- Unit conversion
- Incompatible unit rejection
- Date validation
- Daily digest classification
- Empty digest handling

### Frontend

- Default aisle selection
- Entry-level aisle override
- Missing aisle fallback
- Aisle grouping
- Case-insensitive grouping
- Other aisle ordering

### Scanner

- Health endpoint
- Known barcode lookup
- Unknown barcode handling
- Receipt scan
- Invalid file type rejection
- Empty file rejection
- Oversized file rejection

## Manual End-to-End Tests

- [ ] User registration
- [ ] User login
- [ ] Household creation
- [ ] Household member invitation
- [ ] Grocery item creation
- [ ] Inventory lot creation
- [ ] FEFO stock consumption
- [ ] Grocery list creation
- [ ] Grocery list item addition
- [ ] Grocery item checking
- [ ] Preferred aisle grouping
- [ ] Low-stock suggestions
- [ ] Expiry suggestions
- [ ] Recipe ingredient availability
- [ ] Recipe-to-list integration
- [ ] Barcode lookup
- [ ] Receipt scan and import
- [ ] Duplicate receipt prevention
- [ ] Price history
- [ ] Normalized price comparison
- [ ] Manual digest generation
- [ ] Automatic scheduler registration
- [ ] Actual scheduled 7 AM execution
- [ ] PWA installation
- [ ] Offline fallback
- [ ] Unauthorized access rejection
- [ ] Cross-household access rejection
- [ ] Rate limiting
- [ ] Docker container health
- [ ] Database persistence

## Test Commands

Backend:

    npm test -- --runInBand

Frontend:

    npm test

Scanner:

    python -m pytest -v

## Notes

Manual checks must be marked complete only after
successful verification.

The automated tests provide basic coverage and
do not replace comprehensive integration,
security or production testing.