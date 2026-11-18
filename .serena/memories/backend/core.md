# Backend source map

- Django project/config: `backend/config/` (settings, root URL routes). Root route includes accounts and academics under `/api/`, student enrollment under `/api/student/`, grades under `/api/`, teacher features under `/api/teacher/`, Django Admin under `/admin/`.
- `apps/accounts`: Account/Student/Teacher models, login/JWT, current-user and role-specific profiles.
- `apps/academics`: departments, majors, courses, semesters, classrooms, periods, metadata and semester resolution.
- `apps/teaching`: teaching classes, schedules, teacher-facing class endpoints/admin.
- `apps/enrollment`: student class search/detail, select/drop, student timetable; selection writes must call PostgreSQL functions.
- `apps/grades`: grade items, score matrix/batch writes, student grade history, class statistics/ranking.
- `apps/common`: database helper, API error mapping, permissions and pagination. `apps/db`: schema migrations/management commands; demo data command is `seed_demo`.
- `backend/db/schema_extra.sql` is loaded via migration and defines 9 views, 2 functions, 11 triggers, indexes/EXCLUDE and deferred weight validation; read `docs/database.md` for exact behavior.
- Begin feature work from the authoritative docs in `mem:core`; backend implementation and DB boundaries are detailed here.