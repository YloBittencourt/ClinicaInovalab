// supabase/functions/excluir-paciente/index.ts
//
// Chamada pelo painel admin quando um paciente pede exclusão dos
// dados dele (direito da LGPD). Apaga os arquivos PDF do Storage
// primeiro — apagar só a linha do banco NÃO apaga o arquivo físico,
// deixaria PDF órfão guardado indefinidamente — depois apaga o
// paciente, o que em cascata remove exames e links_acesso.
//
// Os registros em logs_acesso NÃO são apagados: o paciente_id vira
// NULL automaticamente (ON DELETE SET NULL), preservando a prova de
// auditoria "uma exclusão aconteceu nesta data" sem manter dado
// identificável — isso é o comportamento correto pra LGPD, não um bug.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const hmacPepper = Deno.env.get("HMAC_PEPPER")!;

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

async function hashCPF(cpf: string): Promise<string> {
  const digits = cpf.replace(/\D/g, "");
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(hmacPepper),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(digits));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  // Só staff autenticado pode disparar isso — é destrutivo e irreversível.
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Não autenticado" }), { status: 401, headers: jsonHeaders });
  }
  const supabaseAuth = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await supabaseAuth.auth.getUser();
  if (userError || !userData.user) {
    return new Response(JSON.stringify({ error: "Sessão inválida" }), { status: 401, headers: jsonHeaders });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: staffRow } = await admin
    .from("staff").select("id").eq("id", userData.user.id).maybeSingle();
  if (!staffRow) {
    return new Response(JSON.stringify({ error: "Usuário não é staff" }), { status: 403, headers: jsonHeaders });
  }

  const { cpf } = await req.json();
  if (!cpf) {
    return new Response(JSON.stringify({ error: "cpf obrigatório" }), { status: 400, headers: jsonHeaders });
  }

  const cpfHash = await hashCPF(cpf);
  const { data: paciente } = await admin
    .from("pacientes").select("id, nome_completo").eq("cpf_hash", cpfHash).maybeSingle();

  if (!paciente) {
    return new Response(JSON.stringify({ error: "Paciente não encontrado com esse CPF" }), { status: 404, headers: jsonHeaders });
  }

  // 1. Lista todos os exames do paciente pra saber quais arquivos apagar
  const { data: exames } = await admin
    .from("exames").select("arquivo_path").eq("paciente_id", paciente.id);

  const caminhos = (exames ?? []).map((e) => e.arquivo_path);

  // 2. Apaga os PDFs do Storage (se houver algum)
  if (caminhos.length > 0) {
    const { error: storageError } = await admin.storage.from("resultados").remove(caminhos);
    if (storageError) {
      console.error("Erro ao apagar arquivos do storage:", storageError);
      return new Response(JSON.stringify({ error: "Falha ao apagar arquivos. Nada foi excluído — tente novamente." }), { status: 500, headers: jsonHeaders });
    }
  }

  // 3. Apaga o paciente — cascata remove exames e links_acesso.
  // logs_acesso mantém o registro com paciente_id = NULL (auditoria sem dado identificável).
  const { error: deleteError } = await admin.from("pacientes").delete().eq("id", paciente.id);
  if (deleteError) {
    console.error("Erro ao apagar paciente:", deleteError);
    return new Response(JSON.stringify({ error: "Arquivos apagados, mas falha ao remover o cadastro. Contate o suporte técnico." }), { status: 500, headers: jsonHeaders });
  }

  return new Response(JSON.stringify({
    sucesso: true,
    nome_removido: paciente.nome_completo,
    arquivos_removidos: caminhos.length,
  }), { headers: jsonHeaders });
});
