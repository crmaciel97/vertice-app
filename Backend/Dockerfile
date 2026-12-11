# Backend do Vértice — API Express (Node 22).
# Imagem enxuta; instala só dependências de produção e roda src/server.js.
FROM node:22-slim

# pdf-parse/mammoth não precisam de libs extras no slim para o uso atual.
WORKDIR /app

# Instala dependências primeiro (cache de camada).
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

# Código.
COPY . .

# A porta é configurável por env (PORT); o servidor lê process.env.PORT.
ENV NODE_ENV=production
EXPOSE 3333

CMD ["node", "src/server.js"]
