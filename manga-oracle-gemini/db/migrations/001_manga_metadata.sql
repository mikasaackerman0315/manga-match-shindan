create table if not exists manga_metadata_overrides (
  manga_id text primary key,
  volumes integer,
  publication_status text not null default 'unknown',
  latest_release_date date,
  publisher text,
  official_url text,
  verified_at timestamptz,
  review_status text not null default 'unverified',
  updated_at timestamptz not null default now()
);

create table if not exists manga_volumes (
  manga_id text not null,
  volume_number integer,
  isbn10 text,
  isbn13 text,
  release_date date,
  edition_type text not null default 'unknown',
  source_type text not null,
  source_url text not null,
  fetched_at timestamptz not null,
  primary key (manga_id, source_type, source_url)
);

create table if not exists manga_update_candidates (
  id text primary key,
  manga_id text not null,
  proposed_volumes integer,
  proposed_release_date date,
  proposed_status text,
  confidence numeric(5,4) not null,
  evidence jsonb not null default '[]'::jsonb,
  conflicts jsonb not null default '[]'::jsonb,
  decision text not null default 'pending',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table if not exists manga_update_runs (
  id text primary key,
  mode text not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  processed_count integer not null default 0,
  success_count integer not null default 0,
  failure_count integer not null default 0,
  candidate_count integer not null default 0,
  error_summary jsonb not null default '[]'::jsonb
);

create index if not exists manga_update_candidates_manga_id_idx on manga_update_candidates(manga_id);
create index if not exists manga_update_candidates_decision_idx on manga_update_candidates(decision);
