# Frontend do Vértice — build Vite + serve estático via Nginx.
# Estágio 1: build
FROM node:22-slim AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build
# O output fica em /app/dist

# Estágio 2: servir
FROM nginx:1.27-alpine
# Remove a config padrão e copia a nossa
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
