# Task completion checks

- Backend changes: from `backend/`, run `python manage.py test tests` (documented suite: 65 tests). PostgreSQL and project environment variables must be configured.
- Frontend changes: from `frontend/`, run `npm run check`; for full validation use `npm run build` (`astro check && astro build`).
- DB schema changes: update `docs/database.md` and migrations / `backend/db/schema_extra.sql` as applicable; validate with backend tests and migration/runtime checks. Do not treat generated admin tables as part of the 14 business tables.
- Cross-surface behavior changes: align implementation with `docs/design.md` and `docs/api.md`, and cover related endpoints/pages.