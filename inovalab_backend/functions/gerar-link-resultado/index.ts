// supabase/functions/gerar-link-resultado/index.ts
//
// Chamada pelo painel admin (autenticado via Supabase Auth) depois
// que o resultado em PDF já foi enviado pro Storage privado.
// Gera um token aleatório, cria o registro em links_acesso e
// devolve o link pronto pro admin copiar e colar no WhatsApp.
//
// IMPORTANTE: esta function roda com a service_role key, nunca
// exposta ao navegador. O frontend do painel admin chama esta URL
// autenticado com o token de sessão do staff (Supabase Auth), e a
// function confere se quem chamou é staff antes de fazer qualquer coisa.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  // 1. Confirma que quem está chamando é staff autenticado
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
    .from("staff")
    .select("id")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (!staffRow) {
    return new Response(JSON.stringify({ error: "Usuário não é staff" }), { status: 403, headers: jsonHeaders });
  }

  // 2. Lê o exame_id do body
  const { exame_id } = await req.json();
  if (!exame_id) {
    return new Response(JSON.stringify({ error: "exame_id obrigatório" }), { status: 400, headers: jsonHeaders });
  }

  const { data: exame, error: exameError } = await admin
    .from("exames")
    .select("id, status")
    .eq("id", exame_id)
    .maybeSingle();

  if (exameError || !exame) {
    return new Response(JSON.stringify({ error: "Exame não encontrado" }), { status: 404, headers: jsonHeaders });
  }

  // 3. Gera token aleatório de 256 bits — não derivado de nenhum
  // dado do paciente, impossível de adivinhar ou força bruta.
  const tokenBytes = new Uint8Array(32);
  crypto.getRandomValues(tokenBytes);
  const token = Array.from(tokenBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const { error: insertError } = await admin.from("links_acesso").insert({
    exame_id,
    token,
  });

  if (insertError) {
    return new Response(JSON.stringify({ error: "Falha ao criar link" }), { status: 500, headers: jsonHeaders });
  }

  const siteUrl = Deno.env.get("SITE_URL") ?? "https://SEU-DOMINIO-AQUI.com.br";
  const link = `${siteUrl}/resultado?token=${token}`;

  return new Response(JSON.stringify({ link }), { headers: jsonHeaders });
});
