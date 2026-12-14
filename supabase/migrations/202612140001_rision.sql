-- Rision Marketing. Executar uma vez no SQL Editor do projeto da Rision.
begin;
create table public.rision_workspaces (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  metrics jsonb,
  version uuid not null default gen_random_uuid(),
  data jsonb not null default '{"queue":[],"assets":[],"guide":"","colors":["#071632","#142E50","#5085AE","#FF8027","#FFB673","#FFFFFF"]}'::jsonb check (
    jsonb_typeof(data) = 'object' and data ?& array['queue','assets','colors','guide']
    and jsonb_typeof(data->'queue') = 'array'
    and jsonb_typeof(data->'assets') = 'array'
    and jsonb_typeof(data->'colors') = 'array'
    and jsonb_typeof(data->'guide') = 'string'
  )
);
alter table public.rision_workspaces enable row level security;
revoke all on public.rision_workspaces from public, anon, authenticated;
grant select, update on public.rision_workspaces to authenticated;
-- O administrador concede acesso inserindo o UUID em user_id pelo Table Editor.
create policy "Rision pessoal"  on public.rision_workspaces
  for all to authenticated
  using ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false')
  with check ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false');

insert into storage.buckets (id,name,public,file_size_limit)
values ('rision-marketing','rision-marketing',false,90000000);

-- A política restritiva evita que permissões mais amplas já existentes exponham esta pasta.
create policy "Rision isolamento" on storage.objects as restrictive for all to public
using (bucket_id <> 'rision-marketing' or (
 (select auth.uid())::text = (storage.foldername(name))[1]
 and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false'))
with check (bucket_id <> 'rision-marketing' or (
 (select auth.uid())::text = (storage.foldername(name))[1]
 and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false'));
create policy "Rision sem acesso anonimo" on storage.objects as restrictive for all to anon
using (bucket_id <> 'rision-marketing') with check (bucket_id <> 'rision-marketing');
create policy "Rision membros" on storage.objects as restrictive for all to authenticated
using (bucket_id <> 'rision-marketing' or exists (select 1 from public.rision_workspaces where user_id=(select auth.uid())))
with check (bucket_id <> 'rision-marketing' or exists (select 1 from public.rision_workspaces where user_id=(select auth.uid())));
create policy "Rision leitura"  on storage.objects for select to authenticated
using (bucket_id = 'rision-marketing' and (select auth.uid())::text = (storage.foldername(name))[1]
and exists (select 1 from public.rision_workspaces where user_id=(select auth.uid())));
create policy "Rision envio" on storage.objects for insert to authenticated
with check (bucket_id = 'rision-marketing' and (select auth.uid())::text = (storage.foldername(name))[1]
and exists (select 1 from public.rision_workspaces where user_id=(select auth.uid())));
create policy "Rision exclusao" on storage.objects for delete to authenticated
using (bucket_id = 'rision-marketing' and (select auth.uid())::text = (storage.foldername(name))[1]
and exists (select 1 from public.rision_workspaces where user_id=(select auth.uid())));
commit;
