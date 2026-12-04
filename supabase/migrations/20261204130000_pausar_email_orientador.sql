-- Pausa temporária do envio ao orientador (Declarações de avaliação).
-- Para reativar: drop trigger pausar_email_orientador on private.documento_jobs; e decidir quais envios 'envio_pausado' retomar.
create or replace function private.pausar_email_orientador() returns trigger language plpgsql set search_path='' as $$
begin
 if new.tipo='declaracoes_resposta' and new.etapa='email' and new.estado in ('pendente','erro_recuperavel','bloqueado_configuracao') then
  new.estado:='cancelado';new.erro_codigo:='envio_pausado';new.lease_token:=null;new.lease_ate:=null;
 end if;
 return new;
end $$;
drop trigger if exists pausar_email_orientador on private.documento_jobs;
create trigger pausar_email_orientador before insert or update on private.documento_jobs for each row execute function private.pausar_email_orientador();
update private.documento_jobs set updated_at=now() where tipo='declaracoes_resposta' and etapa='email' and estado in ('pendente','erro_recuperavel','bloqueado_configuracao');
