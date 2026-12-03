create or replace function public.conta_autorizada(_uid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_uid and role in ('admin','user')) $$;
revoke execute on function public.conta_autorizada(uuid) from public, anon;
grant execute on function public.conta_autorizada(uuid) to authenticated, service_role;
do $$ declare t text; p text; begin
 for t,p in select * from (values ('orientadores','Autenticados gerenciam orientadores'),('declaracoes_resposta','Autenticados gerenciam declaracoes_resposta'),('oficios','Autenticados gerenciam oficios'),('professores','Autenticados gerenciam professores'),('declaracoes','Autenticados gerenciam declaracoes'),('modelos_oficio','Autenticados gerenciam modelos'),('cursos','Autenticados gerenciam cursos'),('modulos_estagio','Autenticados gerenciam modulos'),('modelos_declaracao_resposta','Autenticados gerenciam modelos_declaracao_resposta'),('modelos_declaracao','Autenticados gerenciam modelos de declaracao')) v(a,b) loop
  execute format('drop policy if exists %I on public.%I',p,t);
  execute format('create policy %I on public.%I for all to authenticated using (public.conta_autorizada(auth.uid())) with check (public.conta_autorizada(auth.uid()))',p,t);
 end loop; end $$;
drop policy if exists "Autenticados podem editar oficios" on public.oficios;
drop policy if exists "Autenticados podem excluir oficios" on public.oficios;
drop policy if exists "Autenticados leem assinatura" on public.assinatura;
create policy "Contas autorizadas leem assinatura" on public.assinatura for select to authenticated using (public.conta_autorizada(auth.uid()));
drop policy if exists "Autenticados atualizam config" on public.configuracoes;
drop policy if exists "Autenticados criam config" on public.configuracoes;
drop policy if exists "Autenticados leem config" on public.configuracoes;
create policy "Contas autorizadas leem config" on public.configuracoes for select to authenticated using (public.conta_autorizada(auth.uid()));
create policy "Contas autorizadas criam config" on public.configuracoes for insert to authenticated with check (public.conta_autorizada(auth.uid()));
create policy "Contas autorizadas atualizam config" on public.configuracoes for update to authenticated using (public.conta_autorizada(auth.uid())) with check (public.conta_autorizada(auth.uid()));
drop policy if exists "Autenticados leem PDFs" on storage.objects;
drop policy if exists "Autenticados enviam PDFs" on storage.objects;
drop policy if exists "Autenticados atualizam PDFs" on storage.objects;
create policy "Contas autorizadas leem PDFs" on storage.objects for select to authenticated using (bucket_id='oficios' and public.conta_autorizada(auth.uid()));
create policy "Contas autorizadas enviam PDFs" on storage.objects for insert to authenticated with check (bucket_id='oficios' and public.conta_autorizada(auth.uid()) and owner_id=auth.uid()::text);
create policy "Contas autorizadas atualizam PDFs" on storage.objects for update to authenticated using (bucket_id='oficios' and public.conta_autorizada(auth.uid())) with check (bucket_id='oficios' and public.conta_autorizada(auth.uid()));