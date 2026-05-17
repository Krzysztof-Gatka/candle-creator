-- Phase 4 migration: replace compatibility_rules (option-pair) with unified rule model.
-- Run this once in the Supabase SQL editor. It preserves existing rule data.

create table rules (
  source_option_id uuid not null references options(id) on delete cascade,
  target_step_id   uuid not null references steps(id)   on delete cascade,
  mode             text not null check (mode in ('all', 'none', 'choose')),
  primary key (source_option_id, target_step_id)
);

create table rule_allowed_options (
  source_option_id uuid not null,
  target_step_id   uuid not null,
  option_id        uuid not null references options(id) on delete cascade,
  primary key (source_option_id, target_step_id, option_id),
  foreign key (source_option_id, target_step_id)
    references rules(source_option_id, target_step_id) on delete cascade
);

-- Migrate existing data: every old pair becomes mode='choose' with one allowed option.
insert into rules (source_option_id, target_step_id, mode)
select distinct cr.source_option_id, o.step_id, 'choose'
from compatibility_rules cr
join options o on o.id = cr.target_option_id;

insert into rule_allowed_options (source_option_id, target_step_id, option_id)
select cr.source_option_id, o.step_id, cr.target_option_id
from compatibility_rules cr
join options o on o.id = cr.target_option_id;

drop table compatibility_rules;
