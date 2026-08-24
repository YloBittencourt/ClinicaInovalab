// supabase/functions/reenviar-resultado/index.ts
//
// Chamada pela página pública /reenviar-resultado.
// Paciente informa CPF + data do exame. Se bater com um registro
// existente E não estourou o rate limit, um novo link é gerado e
// cai na fila de notificação do admin (envio manual pelo WhatsApp).
//
// ATENÇÃO — HMAC_PEPPER precisa ser EXATAMENTE o mesmo valor usado
// no cadastro do paciente (cadastrar-paciente) e guardado só nas
// env vars do Supabase — nunca no código, nunca no banco.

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

  const { cpf, data_exame } = await req.json();
  if (!cpf || !data_exame) {
    return new Response(JSON.stringify({ error: "CPF e data do exame são obrigatórios" }), { status: 400, headers: jsonHeaders });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const ip = req.headers.get("x-forwarded-for") ?? "desconhecido";
  const cpfHash = await hashCPF(cpf);

  // --- RATE LIMITING: máx 3 pedidos de reenvio por CPF em 24h ---
  const { data: paciente } = await admin
    .from("pacientes").select("id").eq("cpf_hash", cpfHash).maybeSingle();

  const respostaGenerica = () => new Response(JSON.stringify({
    message: "Se os dados estiverem corretos, você receberá o link em instantes."
  }), { headers: jsonHeaders });

  if (paciente) {
    const vinteQuatroHorasAtras = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await admin
      .from("logs_acesso")
      .select("id", { count: "exact", head: true })
      .eq("paciente_id", paciente.id)
      .eq("tipo", "pedido_reenvio")
      .gte("criado_em", vinteQuatroHorasAtras);

    if ((count ?? 0) >= 3) {
      await admin.from("logs_acesso").insert({
        paciente_id: paciente.id, tipo: "reenvio_bloqueado_rate_limit", sucesso: false, ip,
      });
      return respostaGenerica();
    }
  }

  // Busca em duas etapas (exame, depois paciente) em vez de usar o
  // select aninhado `pacientes(...)` — mais fácil de depurar, e
  // agora logamos o erro no console da function em vez de deixá-lo
  // desaparecer silenciosamente (o que estava mascarando o problema real).
  const { data: examesEncontrados, error: exameQueryError } = paciente
    ? await admin.from("exames")
        .select("id, paciente_id")
        .eq("paciente_id", paciente.id)
        .eq("data_exame", data_exame)
        .eq("status", "disponivel")
        .order("criado_em", { ascending: false })
        .limit(1)
    : { data: null, error: null };

  if (exameQueryError) {
    console.error("Erro ao buscar exame:", exameQueryError);
  }

  const exameEncontrado = examesEncontrados?.[0] ?? null;

  let exame = null;
  if (exameEncontrado) {
    const { data: pacienteInfo, error: pacienteQueryError } = await admin
      .from("pacientes")
      .select("nome_completo, whatsapp")
      .eq("id", exameEncontrado.paciente_id)
      .single();

    if (pacienteQueryError) {
      console.error("Erro ao buscar paciente:", pacienteQueryError);
    } else {
      exame = { id: exameEncontrado.id, pacientes: pacienteInfo };
    }
  }

  await admin.from("logs_acesso").insert({
    paciente_id: paciente?.id ?? null,
    tipo: exame ? "pedido_reenvio" : (paciente ? "reenvio_exame_nao_encontrado" : "reenvio_cpf_nao_encontrado"),
    sucesso: !!exame,
    ip,
  });

  if (!exame) {
    return respostaGenerica();
  }

  const tokenBytes = new Uint8Array(32);
  crypto.getRandomValues(tokenBytes);
  const token = Array.from(tokenBytes).map((b) => b.toString(16).padStart(2, "0")).join("");

  await admin.from("links_acesso").insert({ exame_id: exame.id, token });

  const siteUrl = Deno.env.get("SITE_URL") ?? "https://SEU-DOMINIO-AQUI.com.br";
  const link = `${siteUrl}/resultado?token=${token}`;

  // Envio manual: cai numa fila que o admin vê no painel.
  await admin.from("notificacoes_admin").insert({
    tipo: "pedido_reenvio",
    exame_id: exame.id,
    paciente_nome: exame.pacientes.nome_completo,
    paciente_whatsapp: exame.pacientes.whatsapp,
    link,
    status: "pendente",
  });

  return respostaGenerica();
});
