-- ============================================================
-- INOVALAB — Sistema de Resultados de Exames
-- Migration 001: schema inicial
-- ============================================================
-- Rode isso no SQL Editor do Supabase (projeto separado da Inovalab,
-- nunca no mesmo projeto do tracker de investimentos pessoal).
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- STAFF (equipe autorizada a usar o painel admin)
-- Vinculado ao auth.users nativo do Supabase Auth.
-- ------------------------------------------------------------
create table staff (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  papel text not null default 'admin' check (papel in ('admin', 'atendente')),
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------
-- PACIENTES
-- cpf_hash: HMAC-SHA256(cpf, PEPPER) — nunca CPF em texto puro.
-- HMAC (não bcrypt) porque precisamos buscar por igualdade
-- ("existe paciente com esse CPF?"), não só verificar senha.
-- O PEPPER fica só nas variáveis de ambiente da Edge Function,
-- nunca no banco — mesmo com dump do banco vazado, ninguém
-- reverte o CPF sem o pepper.
-- ------------------------------------------------------------
create table pacientes (
  id uuid primary key default gen_random_uuid(),
  nome_completo text not null,
  cpf_hash text not null unique,
  whatsapp text not null, -- formato E.164, ex: 5573999999999. Este é o ÚNICO
                           -- número pra onde qualquer link é enviado — nunca
                           -- um número digitado na hora pelo paciente.
  criado_em timestamptz not null default now()
);

create index idx_pacientes_cpf_hash on pacientes(cpf_hash);

-- ------------------------------------------------------------
-- EXAMES
-- arquivo_path aponta pro Storage PRIVADO (bucket 'resultados',
-- público=false). Nunca é uma URL acessível direto.
-- ------------------------------------------------------------
create table exames (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references pacientes(id) on delete cascade,
  nome_exame text not null,
  data_exame date not null,
  arquivo_path text not null,
  status text not null default 'disponivel' check (status in ('disponivel', 'revogado')),
  enviado_por uuid references staff(id),
  criado_em timestamptz not null default now()
);

create index idx_exames_paciente on exames(paciente_id);

-- ------------------------------------------------------------
-- LINKS DE ACESSO
-- token: 32 bytes aleatórios (256 bits) — não é derivado de
-- nenhum dado do paciente, não é adivinhável.
-- ------------------------------------------------------------
create table links_acesso (
  id uuid primary key default gen_random_uuid(),
  exame_id uuid not null references exames(id) on delete cascade,
  token text not null unique,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default (now() + interval '90 days'),
  revogado boolean not null default false,
  ultimo_acesso_em timestamptz
);

create index idx_links_token on links_acesso(token);

-- ------------------------------------------------------------
-- LOGS DE ACESSO (auditoria — obrigatório pra LGPD)
-- Guarda toda tentativa, sucesso ou falha: acesso ao PDF,
-- pedido de reenvio, bloqueio por rate limit.
-- ------------------------------------------------------------
create table logs_acesso (
  id uuid primary key default gen_random_uuid(),
  link_id uuid references links_acesso(id) on delete set null,
  paciente_id uuid references pacientes(id) on delete set null,
  tipo text not null check (tipo in (
    'acesso_pdf', 'link_expirado', 'link_revogado',
    'pedido_reenvio', 'reenvio_bloqueado_rate_limit', 'reenvio_cpf_nao_encontrado'
  )),
  ip text,
  user_agent text,
  sucesso boolean not null,
  criado_em timestamptz not null default now()
);

create index idx_logs_paciente on logs_acesso(paciente_id);
create index idx_logs_criado_em on logs_acesso(criado_em);

-- ------------------------------------------------------------
-- NOTIFICAÇÕES DO ADMIN
-- Fila simples: quando um paciente pede reenvio, cai aqui.
-- O painel admin lista os pendentes; ao marcar como enviado,
-- o admin colou o link no WhatsApp Business manualmente.
-- ------------------------------------------------------------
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

-- ============================================================
-- ROW LEVEL SECURITY
-- Regra geral: nenhuma tabela é acessível por anon/authenticated
-- direto do navegador. Tudo passa por Edge Function usando a
-- service_role key (que ignora RLS por padrão), exceto o painel
-- admin, que autentica via Supabase Auth e cai nas policies abaixo.
-- ============================================================

alter table pacientes enable row level security;
alter table exames enable row level security;
alter table links_acesso enable row level security;
alter table logs_acesso enable row level security;
alter table staff enable row level security;

-- Staff autenticado pode ler/escrever pacientes e exames
-- (é o painel admin fazendo upload de resultado).
create policy "staff_le_pacientes" on pacientes for select
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_cria_pacientes" on pacientes for insert
  with check (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_le_exames" on exames for select
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_cria_exames" on exames for insert
  with check (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_atualiza_exames" on exames for update
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_le_links" on links_acesso for select
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_le_logs" on logs_acesso for select
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_le_notificacoes" on notificacoes_admin for select
  using (exists (select 1 from staff where staff.id = auth.uid()));

create policy "staff_atualiza_notificacoes" on notificacoes_admin for update
  using (exists (select 1 from staff where staff.id = auth.uid()));

-- Staff só vê a própria linha na tabela staff (evita um atendente
-- listar todo mundo que tem acesso admin).
create policy "staff_le_proprio_registro" on staff for select
  using (id = auth.uid());

-- Nenhuma policy pra anon/public em nenhuma tabela = acesso público
-- fica bloqueado por padrão. O paciente NUNCA fala direto com o
-- banco; ele fala com a Edge Function, que usa service_role.

-- ============================================================
-- STORAGE
-- Rode isso separadamente ou crie o bucket pela UI do Supabase:
-- Storage > New bucket > nome "resultados" > Public: OFF
-- ============================================================
