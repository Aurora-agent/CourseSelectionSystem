# Frontend source map

- Astro app under `frontend/src`; route files in `pages/`, layouts in `layouts/`, reusable components in `components/`, shared API/auth/types/lifecycle/theme/timetable helpers in `lib/`, page behavior in `scripts/`, styles in `styles/`.
- Public login: `/login`; student pages: `/student/classes`, `/student/timetable`, `/student/grades`, `/student/profile`; teacher pages: `/teacher/classes`, `/teacher/classes/[id]`, `/teacher/timetable`, `/teacher/profile`; admin is Django `/admin/`.
- Shared API prefix defaults to backend `http://127.0.0.1:8000/api`; JWT and role route guard are frontend concerns, while backend enforces authorization.
- Astro ClientRouter and persistent Astrolabe canvas support transitions from login into app; page scripts use `onPageInit` lifecycle and query DOM during init. UI is Chinese; honor reduced-motion settings.
- See `docs/api.md` for expected route/response/error contracts and `mem:conventions` for lifecycle and DB/business invariants.