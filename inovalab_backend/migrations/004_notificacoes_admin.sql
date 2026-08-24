-- ============================================================
-- INOVALAB — Sistema de Resultados de Exames
-- Migration 004: tabela notificacoes_admin (fila de reenvio manual)
-- ============================================================
-- Essa tabela deveria ter vindo na migration 001, mas foi adicionada
-- depois que você já tinha rodado a 001 pela primeira vez — por isso
-- ela precisa ser criada separadamente agora.
-- ============================================================

create table notificacoes_admin (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'pedido_reenvio',
  exame_id uuid references exames(id) on delete cascade,
  paciente_nome text not null,
  paciente_whatsapp text not null,
  link text not null,
  status text not null default 'pendente' check (status in ('pendente', 'enviado')),
  enviado_por uuid references staff(id),
  enviado_em timestamptz,
  criado_em timestamptz not null default now()
);

create index idx_notificacoes_status on notificacoes_admin(status);

alter table notificacoes_admin enable row level security;

create policy "staff_le_notificacoes" on notificacoes_admin for select
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_atualiza_notificacoes" on notificacoes_admin for update
  using (exists (select 1 from staff where staff.id = auth.uid()));
