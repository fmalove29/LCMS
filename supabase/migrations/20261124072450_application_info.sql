-- Public application metadata only. No customer or financial data belongs here.
create table public.application_info (
  id smallint primary key check (id = 1),
  name text not null check (length(name) > 0),
  version text not null check (length(version) > 0)
);
alter table public.application_info enable row level security;
revoke all on table public.application_info from public, anon, authenticated;
grant select on table public.application_info to anon, authenticated;
create policy "Read public application metadata"
  on public.application_info for select to anon, authenticated using (true);
insert into public.application_info (id, name, version)
values (1, 'LendFlow', '0.3.0');
