# Terrabyte Academy — LMS

Nigeria's premier Learning Management System built with FastAPI + Next.js.

## Quick Start (Development)

### Prerequisites
- Python 3.12+
- Node.js 20+
- PostgreSQL 16
- Redis 7

### 1. Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env      # Edit with your credentials
alembic upgrade head
uvicorn app.main:application --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local  # Edit with your credentials
npm run dev
```

### Google sign-in with Supabase
1. In Supabase, open **Authentication → Providers → Google**, enable Google, and add your Google OAuth client ID and secret. In Google Cloud, add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
2. In Supabase **Authentication → URL Configuration**, add your deployed frontend callback URL (for example, `https://academy.terrabyte.ng/auth/callback`) and local URL `http://localhost:3000/auth/callback` to the redirect URL allow list. Set the site URL to your production frontend.
3. Set these frontend environment variables in `.env.local` and your frontend host (for example, Vercel):
   - `NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<Supabase anon or publishable key>`
4. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the same values in the backend environment (including Render), then redeploy both apps.

The Google button uses Supabase PKCE, then exchanges the verified Google identity for the app's existing JWT session. New Google users are created as students; an existing account's role is preserved. The student role must already be seeded. Never put the Google client secret or Supabase service-role key in frontend variables; only the anon/publishable key belongs there.

### Registration and course application emails
The backend sends an account-created email after email/password registration or a first-time Google sign-in, and an application-received email after a course application succeeds. Email delivery runs after the API response is ready, so SMTP outages do not block signup or enrollment. These messages are receipts, not an email-verification gate; learners can sign in without waiting for an email. Google sign-in continues to rely on Supabase's verified identity.

Configure these variables on the Render **web service** (or in `backend/.env` for local development):
- `SMTP_HOST` (for example, `smtp.gmail.com`)
- `SMTP_PORT` (`587` for STARTTLS, or `465` for implicit TLS)
- `SMTP_USER` and `SMTP_PASSWORD` (use a provider-approved SMTP credential; Gmail requires an App Password)
- `FROM_EMAIL` (an address permitted by your SMTP provider, usually the authenticated sender)
- `FRONTEND_BASE_URL` (the public frontend origin used for email links)

For local setup, copy the placeholders from `backend/.env.example` and fill them in. Render's environment variables are declared in `render.yaml`; add the secret values in the Render dashboard and redeploy. Without valid SMTP credentials, the app still completes registration and applications, but emails are logged as undelivered.

### Persistent uploads (Render)
Uploaded images and files must live in object storage, not the backend's local filesystem. Render's local filesystem is ephemeral; the database can retain an image URL even after a restart or instance replacement removes the file. The backend now refuses uploads when persistent storage is missing rather than reporting success for an image that may disappear.

For Supabase Storage's S3 compatibility, create S3 credentials in the Supabase dashboard, then set `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_NAME`, the `S3_REGION` shown in Supabase's S3 Configuration, and `S3_ENDPOINT_URL` copied from the same screen in the Render **web service**. Keep the bucket private. Set `S3_PUBLIC_BASE_URL` to `https://<your-backend-host>/storage` (use the backend's actual public Render URL); the frontend's image URLs will then go through the backend, which reads the private object using its S3 credentials. This avoids making private course materials public. Do not use the Supabase anon or service-role key as the S3 access key.

The image optimizer can store JPEG and PNG uploads as WebP, so configure the bucket's allowed MIME types to include `image/jpeg`, `image/png`, and `image/webp`. If the bucket rejects an upload, the admin UI displays the storage error returned by the API.

For Amazon S3 instead, use `AWS_ACCESS_KEY`, `AWS_SECRET_KEY`, `AWS_BUCKET`, and `AWS_REGION`. Any S3 bucket policy granting public reads should be limited to public image prefixes, never private `materials/` objects. Keep credentials server-side. Configure the same storage credentials on the Celery worker for generated certificates. Keep `ALLOW_LOCAL_STORAGE=false` in deployed services; it is enabled in the local `.env.example` for development only.

The disappearing-image issue is a storage configuration problem, not a database migration issue; that storage fix requires no database migration. After storage is configured and deployed, re-upload any images that have already disappeared; their previous files cannot be recovered from the database.

### Applying Supabase database migrations
Render starts the API without automatically applying Alembic migrations. Run the SQL scripts from `supabase_migration_sql/` in the Supabase SQL Editor when deploying schema changes. In particular, run `20261227_add_event_course_id.sql` to add the optional event-to-course association required by the current API. This migration is safe to rerun.

### 3. Celery (background jobs)
```bash
cd backend
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo
```

### 4. Local demo logins

To create one local login per dashboard role and a small sample course workflow, start from the `backend` directory with a local SQLite development database:

```powershell
$env:DATABASE_URL = "sqlite+aiosqlite:///./terrabyte.db"
$env:APP_ENV = "development"
python -m app.seed_demo_accounts
Remove-Item Env:APP_ENV
Remove-Item Env:DATABASE_URL
```

The command refuses non-SQLite databases and only creates demo users when their demo email is unused. It prints a randomly generated password once for each new account; copy the output to a secure location. Rerunning it does not reset existing passwords. Demo emails are `superadmin.demo@example.com`, `admin.demo@example.com`, `tutor.demo@example.com`, and `student.demo@example.com`. The seeded `DEMO: Introduction to Geospatial Analysis` course gives the tutor an assigned course and the student an active enrollment, lesson progress, an assignment, and an exam. The printed dashboard links are `/dashboard/superadmin`, `/dashboard/admin`, `/dashboard/tutor`, and `/dashboard/student`. The application does not create a fixed-password administrator during normal startup.

## Docker (Production)
```bash
docker-compose up --build -d
```


## Tech Stack
- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, Redis, Celery
- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Auth**: JWT (access + refresh tokens), bcrypt
- **Payments**: Paystack
- **Storage**: Amazon S3
- **Certificates**: ReportLab PDF generation

## API Docs
http://localhost:8000/api/docs (dev mode only)
