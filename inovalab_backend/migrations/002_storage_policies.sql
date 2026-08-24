-- ============================================================
-- INOVALAB — Sistema de Resultados de Exames
-- Migration 002: políticas de storage
-- ============================================================
-- Sem isso, o bucket "resultados" existe mas ninguém autenticado
-- consegue subir ou ler arquivo nele — RLS do Storage bloqueia
-- por padrão, igual às tabelas do banco.
-- Rode no SQL Editor depois de já ter criado o bucket "resultados"
-- (privado) pela UI.
-- ============================================================

-- Staff autenticado pode subir PDF no bucket "resultados"
create policy "staff_upload_resultados"
on storage.objects for insert
with check (
  bucket_id = 'resultados'
  and exists (select 1 from staff where staff.id = auth.uid())
);

-- Staff autenticado pode ler/baixar os PDFs (ex: conferir antes de gerar o link)
create policy "staff_le_resultados"
on storage.objects for select
using (
  bucket_id = 'resultados'
  and exists (select 1 from staff where staff.id = auth.uid())
);

-- Staff pode substituir um arquivo (ex: corrigir um PDF enviado errado)
create policy "staff_atualiza_resultados"
on storage.objects for update
using (
  bucket_id = 'resultados'
  and exists (select 1 from staff where staff.id = auth.uid())
);

-- Nenhuma policy de select/insert para anon/public = paciente nunca
-- acessa o bucket direto, só via signed URL gerada pela Edge Function
-- acessar-resultado (que usa service_role e ignora RLS).
