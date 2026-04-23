# StockRush API — Error Envelope

All non-2xx responses on migrated endpoints share one shape so clients can
branch on a stable machine-readable `code` instead of parsing free-form
`error` strings. Endpoints that reference this document MUST conform.

## Shape

```json
{
  "error": "Human-facing message",
  "code": "MACHINE_READABLE_CODE",
  "details": [ /* optional, code-specific */ ]
}
```

| Field     | Type     | Required | Notes |
|-----------|----------|----------|-------|
| `error`   | string   | yes      | Human-facing copy. Safe to log; not stable across versions. |
| `code`    | string   | yes      | One of the `ErrorCodes` enum values below. Stable across versions. |
| `details` | any      | no       | Present only when the code defines a payload (today: `VALIDATION_FAILED`). |

## Error codes

Defined in `server/src/utils/errors.js` (`ErrorCodes`):

| Code                     | Typical status | When |
|--------------------------|----------------|------|
| `VALIDATION_FAILED`      | 400 | Request body / params / query rejected by a Zod schema. Carries `details`. |
| `UNAUTHORIZED`           | 401 | Missing or invalid JWT. |
| `INVALID_CREDENTIALS`    | 401 | Login email/password mismatch (no account-enumeration leak). |
| `FORBIDDEN`              | 403 | Authenticated but not allowed. |
| `NOT_FOUND`              | 404 | Target resource missing. |
| `CONFLICT`               | 409 | Unique-constraint conflict (duplicate email/username). |
| `INSUFFICIENT_BALANCE`   | 400 | Buy rejected — wallet under cost. |
| `INSUFFICIENT_HOLDINGS`  | 400 | Sell rejected — quantity exceeds owned position. |
| `INTERNAL_ERROR`         | 500 | Unhandled exception. Message is sanitized to `"Internal server error"`. |

## `VALIDATION_FAILED` details

Each Zod issue is projected to one entry, in schema-declaration order:

```json
{
  "error": "Invalid request",
  "code": "VALIDATION_FAILED",
  "details": [
    { "path": "email",    "message": "Please provide a valid email address" },
    { "path": "password", "message": "Password must be at least 8 characters with uppercase, lowercase, and a number" }
  ]
}
```

`path` uses dot-notation joining of the Zod issue path (e.g. `address.zip`).
For top-level body fields it is just the field name. Empty string when the
whole target failed.

## Coverage

Endpoints currently rendering this envelope: all routes under
`/api/v1/auth`, `/api/v1/trades`, `/api/v1/portfolio`, `/api/v1/leaderboard`.
Other routers still emit the legacy `{ error }` shape and will be migrated
in follow-ups.
