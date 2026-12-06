# Security Notes

## Implemented Controls

- JWT-based authentication
- bcrypt password hashing
- Household membership authorization
- DTO-based input validation
- API rate limiting
- Helmet security headers
- Receipt upload size limits
- Environment-based secret management
- Private environment file exclusion
- Transactional receipt imports

## Dependency Auditing

Backend and frontend dependencies can be audited
using npm audit.

Python dependencies can be audited using pip-audit.

Audit results are time-dependent and must be
reviewed before deployment.

## Secret Management

Never commit real environment files, JWT secrets
or database passwords.

Use the provided environment example files to
configure local deployments.

## Production Considerations

Before public deployment:

- Configure HTTPS.
- Use secure production secrets.
- Review dependency vulnerabilities.
- Configure trusted proxy settings.
- Use shared rate-limiting storage if scaling.
- Improve token storage and session management.
- Validate uploaded image contents.
- Configure monitoring and database backups.
- Perform comprehensive security testing.

## Current Limitations

The project is designed for local demonstration.

JWTs are stored in browser local storage.

The receipt scanner is a demonstration stub.

The basic security audit does not constitute
a professional penetration test.

## Known Dependency Vulnerabilities

The backend dependency audit identified four
high-severity findings associated with Prisma's
transitive dependencies, including deepmerge-ts
and effect.

Prisma 6.19.3 is retained for compatibility with
the existing implementation.

The suggested major-version upgrade has been
deferred to avoid breaking the application.

These vulnerabilities remain unresolved and must
be addressed before public production deployment.
