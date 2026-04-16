# InterviewHub MVP

Web platform prototype for:
- Candidate registration/login
- Interviewer job creation
- Candidate application + pre-screening
- Live video interview with Daily
- Recording link persistence in Supabase
- Dynamic leaderboard and ranking

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase (Auth, Postgres, Storage-ready schema)
- Daily API (`@daily-co/daily-js`) for video calls

## Setup
1. Install dependencies:
   - `npm install`
2. Copy environment file:
   - `copy .env.example .env.local`
3. Fill `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (required for admin interviewer invite API)
   - `BOOTSTRAP_ADMIN_SECRET` (required for one-time admin bootstrap endpoint)
   - `NEXT_PUBLIC_SITE_URL` (used for auth email redirects)
   - `NEXT_PUBLIC_DAILY_ROOM_URL`
   - `DAILY_API_KEY` (required for automatic room creation)
4. In Supabase SQL editor, run `supabase-schema.sql`.
5. (Optional demo data) run `supabase-seed.sql` after replacing user UUIDs.
6. Run app:
   - `npm run dev`

## MVP Routes
- `/auth` -> register/login (candidate/interviewer roles)
- `/auth` -> candidate OTP login/signup + staff password login
- `/admin/interviewers` -> admin invites interviewer accounts by email
- `/api/admin/bootstrap` -> one-time admin bootstrap (promote or invite by email)
- `/interviewer/jobs` -> create jobs and open evaluations
- `/candidate/jobs` -> apply to jobs, screening, interview room
- `/candidate/jobs/[jobId]/screening` -> MCQ pre-screening
- `/candidate/jobs/[jobId]/interview` -> Daily call + recording URL save
- `/interviewer/jobs/[jobId]/evaluate` -> interviewer scoring + feedback
- `/leaderboard` -> real-time ranking table
- `/notifications` -> user notifications

## Ranking Formula
- `final_score = (screening_score * 0.4) + (interview_score * 0.6)`

## Notes
- Daily cloud recording export URL is stored in `interviews.video_url`.
- Middleware now enforces role-based portal access for `/candidate/*` and `/interviewer/*`.
- Resume upload uses the `resumes` Supabase Storage bucket and stores URL in `profiles.resume_url`.
- Screening now reads real questions from `screening_questions` table.
- Critical writes (apply, screening submit, evaluation, Daily room create) are via server API routes.
- Interview scheduling includes interviewer slot creation and candidate slot booking.
- Candidate auth uses Supabase OTP email flow (configure SMTP in Supabase Auth settings).
- Candidate auth uses email verification + password login (configure SMTP in Supabase Auth settings).
- Bootstrap admin once using:
  - `POST /api/admin/bootstrap`
  - Header: `x-bootstrap-secret: <BOOTSTRAP_ADMIN_SECRET>`
  - Body: `{ "email": "your-admin@email.com", "fullName": "Your Admin Name" }`

## Create Interviewer (Admin -> email+password)
- API route: `POST /api/admin/interviewers/create`
- This endpoint creates an interviewer account using Supabase Service Role.
- Body: `{ "email": "interviewer@company.com", "fullName": "Interviewer Name", "password": "StrongPassword!123" }`
