# CourseSelectionSystem

- Domain: student enrollment by `teaching_class`, timetable, grade history; teacher grading; admin maintains academic data. `course` (catalog course) and `teaching_class` (semester offering/section) are distinct entities; students enroll in sections.
- Read authority before behavior/schema changes: `docs/design.md` > `docs/database.md` > `docs/api.md` > `docs/functional-list.md`; original assignment docs in `user_docs/` are read-only. Change docs first when design must change.
- Hard invariants: 14 business tables; no scope additions without design-doc change. PostgreSQL owns selection/drop constraints; application writes enrollment only through `fn_select_class` / `fn_drop_class`. Grade item weights total 100 (deferred DB constraint); total is NULL if any component is missing. One main teacher per teaching class.
- Role boundaries: students access their own records; teachers only their own classes; admins maintain data in Django Admin.
- Module maps: backend `mem:backend/core`; frontend `mem:frontend/core`. Stack and commands: `mem:tech_stack`, `mem:suggested_commands`, `mem:task_completion`; cross-cutting patterns: `mem:conventions`.