# Project conventions

- Database identifiers: English lowercase snake_case, singular table names; Chinese comments/docs/UI. Passwords are Django hashes. Scores use numeric/decimal, not floating-point.
- Keep course catalog (`course`) distinct from semester section (`teaching_class`). Exactly one main teacher is stored on the teaching class.
- Database is authoritative for hard enrollment, schedule, class status/capacity, retake, and grade-weight rules; map DB failures to documented API error codes/messages in Django. Never write enrollment rows directly from application code.
- Teachers require object-level ownership checks (`teaching_class.teacher_id`); students are restricted to own records. Admin uses Django session auth; APIs use JWT.
- Frontend is Chinese. Astro page scripts must initialize through `onPageInit` from `src/lib/page-lifecycle.ts`, re-query DOM inside init; do not cache DOM at module scope or add `data-astro-rerun` to scripts with imports. Respect reduced-motion behavior for persistent canvas effects.