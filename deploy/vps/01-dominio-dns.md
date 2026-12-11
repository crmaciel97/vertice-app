# Etapa 1 — Domínio e DNS (verticeaprova.com.br)

Feito por **você**, no registro.br. Pode rodar em paralelo com o resto.

## 1.1 Registrar o domínio
1. Entre em **https://registro.br** e pesquise `verticeaprova.com.br` (verificado como LIVRE).
2. Registre (precisa do seu CPF + pagamento, ~R$40/ano).
3. **Passo "DNS (opcional)":** deixe o **padrão do registro.br** (Plano A). Não preencha
   servidores DNS próprios. Finalize.

## 1.2 Descobrir o IP público do VPS
No terminal do VPS, rode:
```bash
curl -s ifconfig.me; echo
```
Anote o IP (ex.: `203.0.113.45`). Me passe esse IP.

## 1.3 Criar os registros DNS (quando o domínio ativar)
No painel do registro.br, no seu domínio → **Editar zona DNS**, crie:

| Tipo | Nome        | Valor (TTL padrão) |
|------|-------------|--------------------|
| A    | `@`         | IP do VPS          |
| A    | `www`       | IP do VPS          |

> `@` = o domínio raiz (`verticeaprova.com.br`). `www` = `www.verticeaprova.com.br`.

## 1.4 Conferir a propagação
Pode levar de minutos a algumas horas. Para checar (no seu PC ou no VPS):
```bash
nslookup verticeaprova.com.br
# ou
dig +short verticeaprova.com.br
```
Quando retornar o **IP do VPS**, o DNS propagou e podemos emitir o HTTPS (Etapa 6).

---

**O que me enviar depois desta etapa:**
- O **IP do VPS** (do passo 1.2).
- Confirmação de que o registro foi **concluído** (aparece como "registrado").
- Quando `dig/nslookup` já devolver o IP (para a Etapa 6 de HTTPS).
