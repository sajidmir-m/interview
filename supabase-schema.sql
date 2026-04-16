create extension if not exists "uuid-ossp";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin', 'candidate', 'interviewer')),
  resume_url text,
  skills text,
  created_at timestamptz default now()
);

create table if not exists public.jobs (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text not null,
  required_skills text not null,
  screening_criteria text not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.applications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  screening_score numeric default 0,
  interview_score numeric default 0,
  final_score numeric default 0,
  rank integer,
  created_at timestamptz default now(),
  unique(user_id, job_id)
);

create table if not exists public.interviews (
  id uuid primary key default uuid_generate_v4(),
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  interviewer_id uuid references public.profiles(id),
  job_id uuid not null references public.jobs(id) on delete cascade,
  room_url text not null default '',
  video_url text,
  feedback text,
  technical_score numeric,
  communication_score numeric,
  problem_solving_score numeric,
  overall_rating numeric,
  created_at timestamptz default now(),
  unique(candidate_id, job_id)
);

create table if not exists public.screening_questions (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null,
  created_at timestamptz default now()
);

create table if not exists public.interview_slots (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  interviewer_id uuid not null references public.profiles(id) on delete cascade,
  scheduled_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'booked')),
  booked_candidate_id uuid references public.profiles(id),
  meeting_url text,
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.interviews enable row level security;
alter table public.screening_questions enable row level security;
alter table public.interview_slots enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "profiles_read" on public.profiles;
drop policy if exists "profiles_write_own" on public.profiles;
create policy "profiles_read" on public.profiles for select using (true);
create policy "profiles_write_own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "jobs_read" on public.jobs;
drop policy if exists "jobs_write_interviewer" on public.jobs;
create policy "jobs_read" on public.jobs for select using (true);
create policy "jobs_write_interviewer" on public.jobs
for insert with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer')));

drop policy if exists "applications_read" on public.applications;
drop policy if exists "applications_write_own" on public.applications;
drop policy if exists "applications_update_interviewer" on public.applications;
create policy "applications_read" on public.applications for select using (true);
create policy "applications_write_own" on public.applications
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "applications_update_interviewer" on public.applications
for update
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer')));

drop policy if exists "interviews_read" on public.interviews;
drop policy if exists "interviews_write_auth" on public.interviews;
drop policy if exists "interviews_write_candidate_or_interviewer" on public.interviews;
create policy "interviews_read" on public.interviews for select using (true);
create policy "interviews_write_candidate_or_interviewer" on public.interviews
for all
using (
  auth.uid() = candidate_id
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer'))
)
with check (
  auth.uid() = candidate_id
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer'))
);

drop policy if exists "screening_questions_read" on public.screening_questions;
drop policy if exists "screening_questions_manage_interviewer" on public.screening_questions;
create policy "screening_questions_read" on public.screening_questions for select using (true);
create policy "screening_questions_manage_interviewer" on public.screening_questions
for all
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'interviewer')));

drop policy if exists "interview_slots_read" on public.interview_slots;
drop policy if exists "interview_slots_manage_interviewer" on public.interview_slots;
drop policy if exists "interview_slots_book_candidate" on public.interview_slots;
create policy "interview_slots_read" on public.interview_slots for select using (true);
create policy "interview_slots_manage_interviewer" on public.interview_slots
for all
using (
  auth.uid() = interviewer_id
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
)
with check (
  auth.uid() = interviewer_id
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "interview_slots_book_candidate" on public.interview_slots
for update
using (status = 'open' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'candidate'))
with check (
  status = 'booked'
  and booked_candidate_id = auth.uid()
);

drop policy if exists "notifications_read_own" on public.notifications;
drop policy if exists "notifications_insert_interviewer" on public.notifications;
create policy "notifications_read_own" on public.notifications
for select using (auth.uid() = user_id);
create policy "notifications_insert_interviewer" on public.notifications
for insert
with check (auth.uid() is not null);

create or replace function public.handle_new_user_profile()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), 'User'),
    coalesce((new.raw_user_meta_data ->> 'role')::text, 'candidate')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user_profile();

create or replace function public.compute_final_score()
returns trigger as $$
begin
  new.final_score := round(((coalesce(new.screening_score, 0) * 0.4) + (coalesce(new.interview_score, 0) * 0.6))::numeric, 2);
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_compute_final_score on public.applications;
create trigger trg_compute_final_score
before insert or update of screening_score, interview_score
on public.applications
for each row
execute function public.compute_final_score();

insert into public.screening_questions (job_id, question_text, option_a, option_b, option_c, option_d, correct_option)
select j.id,
  'What does REST stand for?',
  'Representational State Transfer',
  'Remote State Transition',
  'Reliable System Transfer',
  'Request State Trace',
  'Representational State Transfer'
from public.jobs j
where not exists (select 1 from public.screening_questions sq where sq.job_id = j.id);

insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', true)
on conflict (id) do nothing;

drop policy if exists "resume_public_read" on storage.objects;
drop policy if exists "resume_owner_upload" on storage.objects;
create policy "resume_public_read"
on storage.objects for select
using (bucket_id = 'resumes');

create policy "resume_owner_upload"
on storage.objects for insert
with check (
  bucket_id = 'resumes'
  and auth.uid() is not null
  and (storage.foldername(name))[1] = auth.uid()::text
);

