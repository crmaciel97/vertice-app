# Migração do Vértice para o VPS Hostinger — Guia Mestre

Tirar o Vértice do Supabase.com + Render e rodar **tudo no seu VPS Hostinger**, sem
pausar, isolado do **Klinox** (que roda com Nginx + PM2, fora do Docker, e **não pode
ser tocado**).

> Domínio escolhido: **verticeaprova.com.br** (DNS no registro.br — Plano A).
> Stack do Vértice: **Supabase self-hosted (Docker)** + **Backend Node** + **Frontend (Nginx no Docker)**.
> O Nginx do sistema (que serve o Klinox) só ganha **um arquivo novo** de proxy; nada do Klinox é editado.

---

## Visão geral do servidor (do diagnóstico)

- RAM 15Gi (14Gi livre) · 4 vCPU · disco 193G (190G livre) · **sem swap**.
- Docker 29.5.2 + Compose v5.1.4 **já instalados**.
- Klinox: **Nginx** (portas 80/443) + **PM2** (Node, porta 3334). **Não usa Docker.**
- SSH nas portas 22 e 2222.

**Portas que o Vértice vai usar (livres):**
- `8000` → API gateway do Supabase (Kong) — só exposto em 127.0.0.1, o Nginx faz o proxy.
- `3333` → Backend Node — só em 127.0.0.1.
- `8080` → Frontend (Nginx do container) — só em 127.0.0.1.
- Postgres, Auth, Storage etc. ficam **internos ao Docker**, nunca expostos.

Tudo exposto só em `127.0.0.1` (localhost do VPS) e publicado para fora **apenas via o
Nginx do sistema**, com HTTPS no domínio. Isso mantém o Vértice fechado e seguro.

---

## Ordem das etapas (cada uma tem seu arquivo neste diretório)

1. **01-dominio-dns.md** — registrar `verticeaprova.com.br` e apontar DNS pro IP do VPS. *(você)*
2. **02-swap-e-preparo.md** — criar swap de segurança e a pasta do Vértice no VPS. *(comandos)*
3. **03-supabase-selfhosted.md** — subir o Supabase self-hosted (Docker), isolado. *(comandos)*
4. **04-schema-e-dados.md** — aplicar schema/migrações e migrar os dados do Supabase.com. *(comandos + scripts)*
5. **05-backend-frontend.md** — subir backend e frontend em Docker. *(comandos)*
6. **06-nginx-proxy-https.md** — publicar no domínio com HTTPS, sem tocar no Klinox. *(comandos)*
7. **07-google-oauth.md** — reconfigurar o login com Google pro novo domínio. *(você + painel)*
8. **08-testes-e-corte.md** — testar tudo e só então desligar Supabase.com/Render. *(checklist)*

---

## Regras de segurança desta migração

- **Nunca** editar arquivos do Klinox (`/etc/nginx/sites-enabled/klinox`, `~/.pm2`, etc.).
- Todo container do Vértice tem nome com prefixo `vertice-` ou vive em `/opt/vertice`.
- Segredos (senhas do banco, service_role, chaves) **só no VPS**, nunca no git.
  Os arquivos `.env` deste diretório são **modelos** com placeholders.
- Antes de qualquer `nginx -t`/reload, confere que o Klinox continua de pé.
- Só desligar o Supabase.com **depois** que o Vértice no VPS estiver 100% testado.

---

## Como vamos trabalhar

- **Claude** (na máquina Windows): prepara os arquivos, scripts e comandos; não tem SSH no VPS.
- **Você** (no terminal do VPS, via hPanel → Terminal do navegador, ou SSH): cola os
  comandos de cada etapa e devolve a saída. Claude ajusta conforme o resultado.

Status e decisões ficam na memória do projeto (`migracao-vps-hostinger.md`).
