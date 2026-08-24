// supabase/functions/cadastrar-paciente/index.ts
//
// Chamada pelo painel admin. Recebe CPF em texto puro (o admin
// digita normalmente), mas o que é gravado no banco é só o hash
// HMAC — o texto puro nunca toca o disco.
//
// Reaproveita a mesma lógica de hash de reenviar-resultado — se
// duplicar esse arquivo em mais lugares, extrair pra um módulo
// compartilhado (_shared/crypto.ts) vale a pena.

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

function isValidCPF(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== parseInt(digits[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === parseInt(digits[10]);
}

Deno.serve(async (req) => {
  // O navegador manda essa requisição automaticamente antes do POST
  // de verdade, só pra perguntar "posso chamar essa function?".
  // Sem essa resposta, ele nunca chega a mandar o POST real.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  // Confirma staff autenticado — mesma checagem de gerar-link-resultado.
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

  const { nome_completo, cpf, whatsapp } = await req.json();

  if (!nome_completo || !cpf || !whatsapp) {
    return new Response(JSON.stringify({ error: "nome_completo, cpf e whatsapp são obrigatórios" }), { status: 400, headers: jsonHeaders });
  }

  if (!isValidCPF(cpf)) {
    return new Response(JSON.stringify({ error: "CPF inválido" }), { status: 400, headers: jsonHeaders });
  }

  // whatsapp precisa estar em E.164 (ex: 5573999999999) — validação
  // simples aqui, o painel admin deve formatar antes de enviar.
  if (!/^\d{12,13}$/.test(whatsapp)) {
    return new Response(JSON.stringify({ error: "WhatsApp deve estar em formato E.164 (ex: 5573999999999)" }), { status: 400, headers: jsonHeaders });
  }

  const cpfHash = await hashCPF(cpf);

  // Evita duplicar paciente — se já existe, retorna o existente
  // em vez de criar outro registro com CPF repetido.
  const { data: existente } = await admin
    .from("pacientes").select("id").eq("cpf_hash", cpfHash).maybeSingle();

  if (existente) {
    return new Response(JSON.stringify({ id: existente.id, ja_existia: true }), { headers: jsonHeaders });
  }

  const { data: novo, error: insertError } = await admin
    .from("pacientes")
    .insert({ nome_completo, cpf_hash: cpfHash, whatsapp })
    .select("id")
    .single();

  if (insertError) {
    return new Response(JSON.stringify({ error: "Falha ao cadastrar paciente" }), { status: 500, headers: jsonHeaders });
  }

  return new Response(JSON.stringify({ id: novo.id, ja_existia: false }), { headers: jsonHeaders });
});
