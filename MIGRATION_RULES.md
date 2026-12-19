# Migration Rules — UK Quran LMS

## 1. Current Stack & Deployment
- **Legacy stack:** HTML, CSS, JavaScript, and Firebase (Auth + Database/Storage).
- **Target migration stack:** React + Vite + Tailwind CSS. Keep the exact same Firebase backend, credentials, and data schema during migration.
- **Hosting:** Cloudflare Pages (currently reviewing Guest Dashboard at `/Components/Guest/guest`).
- **SPA routing requirement:** Always include `public/_redirects` with `/* /index.html 200` so direct URL refreshes do not return 404 errors.

## 2. Roles & Modules to Preserve (Zero Regressions)
- **Guest / Quest Dashboard:** `LEARN ARABIC`, `QIRA'AT`, `THAJWEED`, `Donate`, `Ask`, `Exit Guest Mode`.
- **Student Dashboard:** Arabic character writing practice, audio pronunciation, progress tracking, certificates.
- **Teacher Dashboard:** Attendance marking, student tracking, reports.
- **Admin Dashboard:** User/role management, CRUD operations, monthly reporting.
- **Migration rule:** Never do a blind all-at-once rewrite. Migrate module by module and preserve role-based route guards (`ProtectedRoute`) for all 4 roles.

## 3. Git Branch & Safety Workflow
- `test` and `main` must stay working and protected. Never do raw migration work directly on `main`.

### A. Create migration branch from `test`
```bash
git checkout test
git pull origin test
git checkout -b migration-v2
B. Savepoints after each step/module
Bash
git add .
git commit -m "Step X: <description>"
git push -u origin migration-v2
C. Merge to test (only after local verification passes)
Bash
git checkout test
git pull origin test
git merge migration-v2
git push origin test
D. Merge to main (only after live Cloudflare test checks pass for all 4 roles)
Bash
git checkout main
git pull origin main
git merge test
git push origin main
E. Emergency rollback / discard migration branch
Bash
git checkout test
git branch -D migration-v2