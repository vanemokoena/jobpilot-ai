create table if not exists pilot_profiles (
  user_id text primary key,
  full_name text not null default '', email text not null default '', phone text not null default '', location text not null default '',
  summary text not null default '', skills text not null default '', education text not null default '', experience text not null default '',
  projects text not null default '', certifications text not null default '',
  cv_filename text, cv_text text, updated_at timestamptz not null default now()
);
create table if not exists pilot_applications (
  id uuid primary key default gen_random_uuid(),
  user_id text not null, job_id text not null, job_title text not null, company text not null, job_url text not null, job_source text not null,
  match_score int not null default 0, resume text not null, cover_letter text not null, status text not null default 'Documents prepared',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);
create index if not exists pilot_applications_user on pilot_applications (user_id, updated_at desc);
