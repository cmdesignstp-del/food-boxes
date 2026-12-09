# FOOD BOXES – fase 1 (loja + encomendas + admin de encomendas)

## Local
1. `cp .env.example .env.local` e preencher as 3 chaves (Supabase → Project Settings → API).
2. `npm install && npm run dev` → http://localhost:3000 (loja) e /admin.

## Número MB WAY (SQL Editor do Supabase)
`update business_settings set value='"912345678"' where key='mbway_number';`

## Vercel
Importar o repositório e criar as mesmas 3 variáveis em Settings → Environment Variables. `SUPABASE_SERVICE_ROLE_KEY` nunca leva o prefixo NEXT_PUBLIC.

## Fotos
Enviar para o bucket `fotos` e colar o URL em `products.image_url` / `extras.image_url` (o editor no admin vem na fase 2).
