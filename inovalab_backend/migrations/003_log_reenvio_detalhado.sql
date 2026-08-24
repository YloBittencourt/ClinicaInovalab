-- ============================================================
-- INOVALAB — Sistema de Resultados de Exames
-- Migration 003: granularidade extra no log de reenvio
-- ============================================================
-- Antes, "reenvio_cpf_nao_encontrado" cobria dois casos diferentes
-- (CPF não existe vs. CPF existe mas data do exame não bate), o que
-- dificultava diagnosticar problema de teste/suporte. Agora são
-- dois tipos distintos — isso NÃO muda a resposta que o paciente
-- vê (continua genérica), só melhora o log interno.
-- ============================================================

alter table logs_acesso drop constraint logs_acesso_tipo_check;

alter table logs_acesso add constraint logs_acesso_tipo_check check (tipo in (
  'acesso_pdf', 'link_expirado', 'link_revogado',
  'pedido_reenvio', 'reenvio_bloqueado_rate_limit',
  'reenvio_cpf_nao_encontrado', 'reenvio_exame_nao_encontrado'
));
