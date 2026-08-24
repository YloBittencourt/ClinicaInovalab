// supabase/functions/_shared/cors.ts
//
// Sem isso, toda chamada feita a partir do navegador (painel admin,
// páginas públicas do site) é bloqueada pelo próprio navegador antes
// de chegar na function — o erro aparece como "Failed to send a
// request", que não tem nada a ver com a lógica de dentro da function.
//
// Em produção, troque "*" pelo domínio real do painel/site assim que
// estiver definido (ex: "https://admin.inovalab.com.br"), pra não
// deixar qualquer site do mundo conseguir chamar suas functions.

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
