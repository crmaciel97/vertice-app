# Etapa 2 — Swap de segurança e preparo da pasta do Vértice

Comandos para você colar no **terminal do VPS** (como root). Nada aqui toca no Klinox.

## 2.1 Criar swap de 4 GB (boa prática; o VPS está sem swap)
O swap evita que um pico de memória derrube processos (inclusive o Klinox). Não atrapalha
nada — só entra em ação se a RAM apertar.

```bash
# cria só se ainda não existir
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile && \
  chmod 600 /swapfile && \
  mkswap /swapfile && \
  swapon /swapfile && \
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
echo "=== swap agora ===" && swapon --show && free -h
```
Esperado: aparecer `/swapfile 4G` em `swapon --show`.

## 2.2 Criar a pasta do Vértice (isolada)
Tudo do Vértice vai viver em `/opt/vertice`, separado do Klinox.

```bash
mkdir -p /opt/vertice && cd /opt/vertice && pwd && ls -la
```

## 2.3 Conferir que o Klinox continua de pé
```bash
echo "=== PM2 (Klinox) ===" && pm2 list 2>/dev/null
echo "=== Nginx ===" && systemctl is-active nginx
echo "=== Klinox responde? ===" && curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:80
```
Esperado: PM2 listando o Klinox `online`, nginx `active`, e um código HTTP (200/301/302).

---

**O que me enviar:** a saída dos três blocos (swap, pasta criada, Klinox de pé).
Se algo falhar (ex.: `fallocate` não existe), me mande o erro que eu adapto.
