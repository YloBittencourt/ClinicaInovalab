# ClinicaInovalab

Site institucional estático da InovaLab Análises Clínicas (Ilhéus - BA), localizado em `inovalab_build/`.

## Estrutura

- `inovalab_build/` — página inicial (`index.html`), central de preparo (`exames.js`), portal de solicitação de resultados via WhatsApp (`resultados/index.html`) e CSS compilado com Tailwind (`css/style.css`).

## Recompilar CSS

Sempre que alterar classes Tailwind em `inovalab_build/`:

```bash
cd inovalab_build
npm run build:css
```

## Backup do painel admin e backend

O painel administrativo (`inovalab-admin/`) e o backend Supabase (`inovalab-backend/`) foram removidos da branch principal a pedido do cliente e permanecem preservados na branch **`backup/admin-supabase`** caso sejam necessários no futuro.
