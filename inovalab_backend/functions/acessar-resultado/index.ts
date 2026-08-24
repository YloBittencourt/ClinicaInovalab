// supabase/functions/acessar-resultado/index.ts
//
// Chamada pela página pública /resultado/:token (sem login).
// Valida o token, checa expiração/revogação, registra o acesso
// no log de auditoria e devolve uma signed URL de curtíssima
// duração pro PDF — o navegador nunca recebe um caminho
// permanente do Storage.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const token = url.searchParams.get("token");

  if (!token) {
    return new Response(JSON.stringify({ error: "Token ausente" }), { status: 400, headers: jsonHeaders });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const ip = req.headers.get("x-forwarded-for") ?? "desconhecido";
  const userAgent = req.headers.get("user-agent") ?? "desconhecido";

  const { data: link } = await admin
    .from("links_acesso")
    .select("id, expira_em, revogado, exame_id, exames(arquivo_path, status, paciente_id)")
    .eq("token", token)
    .maybeSingle();

  const logBase = { link_id: link?.id ?? null, ip, user_agent: userAgent };

  // Token não existe
  if (!link) {
    await admin.from("logs_acesso").insert({ ...logBase, tipo: "link_expirado", sucesso: false });
    return new Response(JSON.stringify({ error: "Link inválido" }), { status: 404, headers: jsonHeaders });
  }

  // Revogado manualmente (ex: resultado corrigido, admin invalidou o antigo)
  if (link.revogado) {
    await admin.from("logs_acesso").insert({
      ...logBase, paciente_id: link.exames.paciente_id, tipo: "link_revogado", sucesso: false,
    });
    return new Response(JSON.stringify({ error: "Este link não é mais válido. Solicite um novo." }), { status: 410, headers: jsonHeaders });
  }

  // Expirado (90 dias)
  if (new Date(link.expira_em) < new Date()) {
    await admin.from("logs_acesso").insert({
      ...logBase, paciente_id: link.exames.paciente_id, tipo: "link_expirado", sucesso: false,
    });
    return new Response(JSON.stringify({ error: "Este link expirou. Solicite o reenvio." }), { status: 410, headers: jsonHeaders });
  }

  // Exame foi marcado como revogado independentemente do link
  if (link.exames.status === "revogado") {
    return new Response(JSON.stringify({ error: "Este resultado não está mais disponível." }), { status: 410, headers: jsonHeaders });
  }

  // Gera signed URL de curtíssima duração — 5 minutos é tempo
  // suficiente pro navegador carregar o PDF, não pra reenviar o link.
  const { data: signed, error: signError } = await admin.storage
    .from("resultados")
    .createSignedUrl(link.exames.arquivo_path, 300);

  if (signError || !signed) {
    return new Response(JSON.stringify({ error: "Falha ao gerar acesso ao arquivo" }), { status: 500, headers: jsonHeaders });
  }

  // Log de sucesso + atualiza último acesso
  await admin.from("logs_acesso").insert({
    ...logBase, paciente_id: link.exames.paciente_id, tipo: "acesso_pdf", sucesso: true,
  });
  await admin.from("links_acesso").update({ ultimo_acesso_em: new Date().toISOString() }).eq("id", link.id);

  return new Response(JSON.stringify({ url: signed.signedUrl }), { headers: jsonHeaders });
});
