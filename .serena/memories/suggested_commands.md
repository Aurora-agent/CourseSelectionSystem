# Commands (Windows PowerShell, from repository root)

- Backend tests: `Set-Location .\backend; python manage.py test tests`
- Start backend: `Set-Location .\backend; python manage.py runserver 127.0.0.1:8000`
- Rebuild demo data: `Set-Location .\backend; python manage.py seed_demo --reset` (destructive to demo DB data; only run when intended).
- Frontend dev: `Set-Location .\frontend; npm run dev`
- Frontend validation/build: `Set-Location .\frontend; npm run check` / `npm run build`
- Backend requires configured PostgreSQL environment; see `backend/README.md` for DB setup and demo login accounts.