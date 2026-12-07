-- Pedidos de titulares (LGPD, art. 18). Qualquer pessoa pode registrar; só administradores leem e respondem.
create table if not exists public.solicitacoes_lgpd (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 3 and 150),
  email text not null check (char_length(email) between 5 and 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefone text check (telefone is null or char_length(telefone) <= 30),
  vinculo text not null check (char_length(vinculo) between 1 and 100),
  tipo text not null check (tipo in ('confirmacao','acesso','correcao','anonimizacao_eliminacao','portabilidade','eliminacao_consentimento','informacao_compartilhamento','revogacao','oposicao','revisao_decisao','outro')),
  descricao text not null check (char_length(descricao) between 10 and 3000),
  status text not null default 'recebida' check (status in ('recebida','em_analise','respondida','arquivada')),
  resposta text,
  created_at timestamptz not null default now(),
  respondida_em timestamptz
);
alter table public.solicitacoes_lgpd enable row level security;

drop policy if exists "titular registra pedido" on public.solicitacoes_lgpd;
create policy "titular registra pedido" on public.solicitacoes_lgpd for insert to anon, authenticated
  with check (status = 'recebida' and resposta is null and respondida_em is null);
drop policy if exists "admin le pedidos" on public.solicitacoes_lgpd;
create policy "admin le pedidos" on public.solicitacoes_lgpd for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));
drop policy if exists "admin atualiza pedidos" on public.solicitacoes_lgpd;
create policy "admin atualiza pedidos" on public.solicitacoes_lgpd for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

revoke all on public.solicitacoes_lgpd from anon, authenticated;
grant insert on public.solicitacoes_lgpd to anon, authenticated;
grant select, update on public.solicitacoes_lgpd to authenticated;
