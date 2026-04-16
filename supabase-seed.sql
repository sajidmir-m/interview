-- Safe seed for real Supabase projects.
-- Prerequisite: create at least 4 auth users first:
--   1 admin + 1 interviewer + 2 candidates
-- This script maps the earliest users in auth.users and avoids hardcoded UUIDs.

with picked_users as (
  select
    u.id,
    u.email,
    row_number() over (order by u.created_at asc) as rn
  from auth.users u
  order by u.created_at asc
  limit 4
)
insert into public.profiles (id, full_name, role, skills)
select
  p.id,
  case
    when p.rn = 1 then 'Admin Demo'
    when p.rn = 2 then 'Interviewer Demo'
    when p.rn = 3 then 'Candidate Demo One'
    else 'Candidate Demo Two'
  end as full_name,
  case
    when p.rn = 1 then 'admin'
    when p.rn = 2 then 'interviewer'
    else 'candidate'
  end as role,
  case
    when p.rn = 1 then 'Administration, Hiring Operations'
    when p.rn = 2 then 'Hiring, Backend, System Design'
    when p.rn = 3 then 'React, Node.js, PostgreSQL'
    else 'Next.js, TypeScript, Supabase'
  end as skills
from picked_users p
on conflict (id) do update
set
  full_name = excluded.full_name,
  role = excluded.role,
  skills = excluded.skills;

do $$
declare
  interviewer_id uuid;
  candidate_one_id uuid;
  candidate_two_id uuid;
  seeded_job_id uuid;
begin
  select id into interviewer_id
  from public.profiles
  where role = 'interviewer'
  order by created_at asc
  limit 1;

  select id into candidate_one_id
  from public.profiles
  where role = 'candidate'
  order by created_at asc
  limit 1;

  select id into candidate_two_id
  from public.profiles
  where role = 'candidate'
  order by created_at asc
  offset 1
  limit 1;

  if interviewer_id is null or candidate_one_id is null then
    raise exception 'Need at least 1 interviewer and 2 candidates in profiles before seeding.';
  end if;

  insert into public.jobs (title, description, required_skills, screening_criteria, created_by)
  values (
    'Full Stack Developer',
    'Build and scale a SaaS app',
    'React, Node.js, SQL',
    'JS fundamentals, API design, SQL queries',
    interviewer_id
  )
  on conflict do nothing;

  select id into seeded_job_id
  from public.jobs
  where created_by = interviewer_id and title = 'Full Stack Developer'
  order by created_at desc
  limit 1;

  if seeded_job_id is null then
    raise exception 'Failed to resolve seeded job id.';
  end if;

  insert into public.screening_questions (
    job_id, question_text, option_a, option_b, option_c, option_d, correct_option
  )
  values
    (seeded_job_id, 'Which hook manages local state in React?', 'useContext', 'useRef', 'useState', 'useMemo', 'useState'),
    (seeded_job_id, 'Which SQL clause filters rows?', 'ORDER BY', 'GROUP BY', 'WHERE', 'HAVING', 'WHERE'),
    (seeded_job_id, 'What does HTTP 201 mean?', 'Created', 'Accepted', 'No Content', 'Unauthorized', 'Created')
  on conflict do nothing;

  insert into public.applications (user_id, job_id, screening_score, interview_score)
  values
    (candidate_one_id, seeded_job_id, 72, 0)
  on conflict (user_id, job_id) do nothing;

  if candidate_two_id is not null then
    insert into public.applications (user_id, job_id, screening_score, interview_score)
    values
      (candidate_two_id, seeded_job_id, 86, 0)
    on conflict (user_id, job_id) do nothing;
  end if;

  insert into public.interview_slots (job_id, interviewer_id, scheduled_at, status)
  values
    (seeded_job_id, interviewer_id, now() + interval '1 day', 'open'),
    (seeded_job_id, interviewer_id, now() + interval '2 day', 'open')
  on conflict do nothing;
end $$;

