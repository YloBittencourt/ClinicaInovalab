-- ============================================================
-- INOVALAB — Sistema de Resultados de Exames
-- Migration 005: agendamento automático de limpeza + novos tipos de log
-- ============================================================
-- ATENÇÃO: antes de rodar esta migration, você precisa ter guardado
-- a service_role key no Vault do Supabase (passo manual, feito
-- direto no SQL Editor, NUNCA salvo neste arquivo):
--
--   select vault.create_secret(
--     'COLE_SUA_SERVICE_ROLE_KEY_AQUI',
--     'service_role_key_cron'
--   );
--
-- Rode esse comando isolado, confirme que funcionou, e SÓ DEPOIS
-- rode o restante desta migration abaixo.
-- ============================================================

-- Novos tipos de evento no log, usados pelas functions de retenção/exclusão
alter table logs_acesso drop constraint logs_acesso_tipo_check;

alter table logs_acesso add constraint logs_acesso_tipo_check check (tipo in (
  'acesso_pdf', 'link_expirado', 'link_revogado',
  'pedido_reenvio', 'reenvio_bloqueado_rate_limit',
  'reenvio_cpf_nao_encontrado', 'reenvio_exame_nao_encontrado'
));

-- Habilita as extensões necessárias pro agendamento
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Roda todo dia às 3h da manhã (horário de menor movimento)
select cron.schedule(
  'limpar-resultados-expirados-diario',
  '0 3 * * *',
  $$
  select net.http_post(
    url := 'https://ajyiskchmliaaiyvuecd.supabase.co/functions/v1/limpar-resultados-expirados',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'service_role_key_cron'
      ),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Pra conferir que o agendamento foi criado:
-- select * from cron.job;

-- Pra apagar o agendamento no futuro, se precisar:
-- select cron.unschedule('limpar-resultados-expirados-diario');
