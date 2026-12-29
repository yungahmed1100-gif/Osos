import { safeSql } from '@osos/pg-meta'

export const DATA_LAW_SCHEMA = 'osos_law'

export const INSTALL_DATA_LAW_SQL = safeSql`
begin;

create schema osos_law;
revoke all on schema osos_law from public;

create table osos_law.consents (
  id uuid primary key default gen_random_uuid(),
  person text not null check (length(person) between 1 and 320),
  purpose text not null check (length(purpose) between 1 and 500),
  notice text not null check (length(notice) between 1 and 5000),
  source text not null default 'dashboard' check (source in ('app', 'dashboard')),
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create index on osos_law.consents (person);

create table osos_law.processing_records (
  id uuid primary key default gen_random_uuid(),
  data_held text not null,
  purpose text not null,
  who_has_access text not null,
  recipients text not null,
  kept_for text not null,
  created_at timestamptz not null default now()
);

create table osos_law.requests (
  id uuid primary key default gen_random_uuid(),
  person text not null,
  kind text not null check (kind in ('copy', 'correct', 'erase', 'move', 'stop')),
  received_at timestamptz not null default now(),
  completed_at timestamptz
);

create table osos_law.breaches (
  id uuid primary key default gen_random_uuid(),
  summary text not null,
  people_affected text not null,
  actions_taken text not null,
  is_high_risk boolean not null default false,
  discovered_at timestamptz not null default now(),
  reported_at timestamptz,
  people_told_at timestamptz
);

create table osos_law.person_tables (
  schema_name text not null,
  table_name text not null,
  person_column text not null,
  primary key (schema_name, table_name)
);

-- Holds a hash of the person and column names only, so the log is not another copy of personal data
create table osos_law.activity (
  id bigint generated always as identity primary key,
  happened_at timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text not null,
  person_hash text,
  changed_columns text[]
);
create index on osos_law.activity (person_hash);

create function osos_law.hash_person(person text) returns text
language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(person, 'UTF8')), 'hex') $$;

create function osos_law.current_actor() returns text
language sql stable set search_path = ''
as $$
  select coalesce(
    'user ' || (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'),
    'role ' || coalesce(nullif(current_setting('role', true), 'none'), session_user)
  )
$$;

create function osos_law.keep_activity() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'The activity log cannot be changed';
end $$;

create trigger keep_activity before update or delete or truncate on osos_law.activity
for each statement execute function osos_law.keep_activity();

create function osos_law.log_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op = 'INSERT' then '{}' else to_jsonb(old) end;
  new_row jsonb := case when tg_op = 'DELETE' then '{}' else to_jsonb(new) end;
begin
  insert into osos_law.activity (actor, action, target, person_hash, changed_columns)
  values (
    osos_law.current_actor(),
    lower(tg_op),
    format('%I.%I', tg_table_schema, tg_table_name),
    osos_law.hash_person(coalesce(new_row ->> tg_argv[0], old_row ->> tg_argv[0])),
    case when tg_op = 'UPDATE' then array(
      select key from jsonb_each(new_row) where value is distinct from old_row -> key order by key
    ) end
  );
  return null;
end $$;

create function osos_law.watch_table(target_schema text, target_table text, target_column text) returns void
language plpgsql set search_path = ''
as $$
begin
  if target_schema = 'osos_law' then
    raise exception 'Choose a table from your app';
  end if;
  execute format(
    'create or replace trigger osos_law_activity after insert or update or delete on %I.%I for each row execute function osos_law.log_change(%L)',
    target_schema, target_table, target_column
  );
  perform 1 from pg_catalog.pg_attribute
  where attrelid = format('%I.%I', target_schema, target_table)::regclass
    and attname = target_column and attnum > 0 and not attisdropped;
  if not found then
    raise exception 'Column % was not found in %.%', target_column, target_schema, target_table;
  end if;
  insert into osos_law.person_tables values (target_schema, target_table, target_column)
  on conflict (schema_name, table_name) do update set person_column = excluded.person_column;
end $$;

create function osos_law.unwatch_table(target_schema text, target_table text) returns void
language plpgsql set search_path = ''
as $$
begin
  if to_regclass(format('%I.%I', target_schema, target_table)) is not null then
    execute format('drop trigger if exists osos_law_activity on %I.%I', target_schema, target_table);
  end if;
  delete from osos_law.person_tables where schema_name = target_schema and table_name = target_table;
end $$;

create function osos_law.find_person(target_person text) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  entry record;
  matches bigint;
  result jsonb := '[]';
begin
  for entry in select * from osos_law.person_tables order by 1, 2 loop
    execute format('select count(*) from %I.%I where %I::text = $1', entry.schema_name, entry.table_name, entry.person_column)
      into matches using target_person;
    result := result || jsonb_build_object('table', entry.schema_name || '.' || entry.table_name, 'rows', matches);
  end loop;
  return result;
end $$;

create function osos_law.export_person(target_person text) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  entry record;
  found_rows jsonb;
  result jsonb := '{}';
begin
  for entry in select * from osos_law.person_tables order by 1, 2 loop
    execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]'') from %I.%I t where t.%I::text = $1', entry.schema_name, entry.table_name, entry.person_column)
      into found_rows using target_person;
    result := result || jsonb_build_object(entry.schema_name || '.' || entry.table_name, found_rows);
  end loop;
  insert into osos_law.activity (actor, action, target, person_hash)
  values (osos_law.current_actor(), 'export', 'one person', osos_law.hash_person(target_person));
  return jsonb_build_object(
    'person', target_person,
    'exported_at', now(),
    'data', result,
    'consents', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from osos_law.consents c where c.person = target_person)
  );
end $$;

create function osos_law.erase_person(target_person text) returns bigint
language plpgsql set search_path = ''
as $$
declare
  entry record;
  removed bigint;
  total bigint := 0;
begin
  for entry in select * from osos_law.person_tables order by 1, 2 loop
    execute format('delete from %I.%I where %I::text = $1', entry.schema_name, entry.table_name, entry.person_column)
      using target_person;
    get diagnostics removed = row_count;
    total := total + removed;
  end loop;
  insert into osos_law.activity (actor, action, target, person_hash)
  values (osos_law.current_actor(), 'erase', 'one person', osos_law.hash_person(target_person));
  return total;
end $$;

-- Apps call these two through the API. The person always comes from the session, never from the caller.
create function public.osos_give_consent(purpose text, notice text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  consent_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to give consent';
  end if;
  insert into osos_law.consents (person, purpose, notice, source)
  values (auth.uid()::text, osos_give_consent.purpose, osos_give_consent.notice, 'app')
  returning id into consent_id;
  return consent_id;
end $$;

create function public.osos_withdraw_consent(purpose text) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  changed integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in to withdraw consent';
  end if;
  update osos_law.consents c set withdrawn_at = now()
  where c.person = auth.uid()::text and c.purpose = osos_withdraw_consent.purpose and c.withdrawn_at is null;
  get diagnostics changed = row_count;
  return changed;
end $$;

revoke all on all tables in schema osos_law from public, anon, authenticated;
revoke all on all functions in schema osos_law from public, anon, authenticated;
revoke all on function public.osos_give_consent(text, text) from public, anon;
revoke all on function public.osos_withdraw_consent(text) from public, anon;
grant execute on function public.osos_give_consent(text, text) to authenticated;
grant execute on function public.osos_withdraw_consent(text) to authenticated;

commit;
`
