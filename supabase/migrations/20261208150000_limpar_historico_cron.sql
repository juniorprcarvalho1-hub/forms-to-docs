-- O histórico da rotina automática (a cada minuto) crescia sem limite: ~1.440 linhas por dia.
-- Mantém apenas os últimos 7 dias e limpa todo dia às 03:17 (horário UTC).
delete from cron.job_run_details where end_time < now() - interval '7 days';
select cron.schedule('limpar-historico-cron', '17 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
