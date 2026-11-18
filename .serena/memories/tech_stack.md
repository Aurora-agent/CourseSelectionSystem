# Tech stack

- Backend: Python 3.12+; Django 6.1, DRF, SimpleJWT; PostgreSQL 14+ with `btree_gist`; psycopg2. Project's backend README reports current validation on Python 3.14.5 and PostgreSQL 18.6.
- Frontend: Astro 7, TypeScript, Bootstrap 5, Tailwind CSS 4; npm. Astro ClientRouter is enabled.
- DB source of truth: Django migrations create tables; `backend/db/schema_extra.sql` adds views, functions, triggers, EXCLUDE constraints, and deferred constraints through a migration.
- Timezone: Asia/Shanghai; Django `USE_TZ=True`.
- Backend dependencies: `backend/requirements.txt`; frontend scripts/dependencies: `frontend/package.json`.