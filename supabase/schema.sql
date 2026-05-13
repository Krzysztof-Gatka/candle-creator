-- Run this in the Supabase SQL editor to create the full schema.

create extension if not exists "uuid-ossp";

create table steps (
  id       uuid primary key default uuid_generate_v4(),
  name     text not null,
  position int  not null
);

create table options (
  id        uuid primary key default uuid_generate_v4(),
  step_id   uuid not null references steps(id) on delete cascade,
  name      text not null,
  image_url text not null default '',
  available boolean not null default true,
  position  int  not null
);

create table compatibility_rules (
  source_option_id uuid not null references options(id) on delete cascade,
  target_option_id uuid not null references options(id) on delete cascade,
  primary key (source_option_id, target_option_id)
);

create table submissions (
  id            uuid        primary key default uuid_generate_v4(),
  submitted_at  timestamptz not null default now(),
  customer_name text        not null,
  email         text        not null,
  phone         text        not null,
  quantity      int         not null,
  notes         text
);

create table submission_selections (
  submission_id uuid not null references submissions(id) on delete cascade,
  step_id       uuid not null references steps(id),
  option_id     uuid not null references options(id),
  primary key (submission_id, step_id)
);
