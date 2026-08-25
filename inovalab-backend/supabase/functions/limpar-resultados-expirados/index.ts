// supabase/functions/limpar-resultados-expirados/index.ts
//
// NÃO é chamada pelo navegador — é disparada automaticamente todo
// dia por um agendamento no próprio banco (pg_cron + pg_net, ver
// migration 005). Protegida pela verificação padrão de JWT do
// Supabase: o cron job manda a service_role key no header
// Authorization, o que já satisfaz a checagem da plataforma.
//
// Prazo de retenção: 30 dias após o último link daquele exame ter
// expirado (links duram 90 dias => 120 dias desde a criação do
// exame até a exclusão definitiva). Ajuste o valor de
// DIAS_DE_MARGEM_APOS_EXPIRACAO se a clínica quiser outro prazo.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const DIAS_DE_MARGEM_APOS_EXPIRACAO = 30;

Deno.serve(async (req) => {
  const admin = createClient(supabaseUrl, serviceRoleKey);

  const limiteIso = new Date(
    Date.now() - DIAS_DE_MARGEM_APOS_EXPIRACAO * 24 * 60 * 60 * 1000
  ).toISOString();

  // Busca exames disponíveis que tenham pelo menos um link, e cujo
  // link mais recente já expirou há mais de DIAS_DE_MARGEM_APOS_EXPIRACAO.
  // Feito em duas consultas (não uma só com join complexo) pra manter
  // fácil de depurar — mesma lição do bug do reenviar-resultado.
  const { data: candidatos, error: buscaError } = await admin
    .from("links_acesso")
    .select("exame_id, expira_em")
    .lt("expira_em", limiteIso);

  if (buscaError) {
    console.error("Erro ao buscar candidatos:", buscaError);
    return new Response(JSON.stringify({ error: "Falha na busca" }), { status: 500 });
  }

  // Agrupa por exame_id e pega a data de expiração mais recente de cada um —
  // só queremos apagar se TODOS os links daquele exame já passaram da margem,
  // não só o mais antigo (um exame pode ter mais de um link ao longo do tempo,
  // por causa de reenvios).
  const maisRecentePorExame = new Map<string, string>();
  for (const row of candidatos ?? []) {
    const atual = maisRecentePorExame.get(row.exame_id);
    if (!atual || row.expira_em > atual) {
      maisRecentePorExame.set(row.exame_id, row.expira_em);
    }
  }

  let apagados = 0;
  const erros: string[] = [];

  for (const [exameId] of maisRecentePorExame) {
    // Confirma que o exame ainda está "disponivel" (não foi apagado
    // manualmente antes) e busca o caminho do arquivo.
    const { data: exame } = await admin
      .from("exames")
      .select("arquivo_path, status")
      .eq("id", exameId)
      .maybeSingle();

    if (!exame || exame.status !== "disponivel") continue;

    const { error: storageError } = await admin.storage
      .from("resultados")
      .remove([exame.arquivo_path]);

    if (storageError) {
      erros.push(`exame ${exameId}: ${storageError.message}`);
      continue; // não apaga o registro se o arquivo não pôde ser removido
    }

    const { error: deleteError } = await admin.from("exames").delete().eq("id", exameId);
    if (deleteError) {
      erros.push(`exame ${exameId}: ${deleteError.message}`);
      continue;
    }

    apagados++;
  }

  console.log(`Limpeza concluída: ${apagados} exame(s) removido(s). Erros: ${erros.length}`);

  return new Response(JSON.stringify({ apagados, erros }), {
    headers: { "Content-Type": "application/json" },
  });
});
