# ── ETAPA 1: Construcción ────────────────────────────────────────────────────
# Compilamos la aplicación React con Vite
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Vite genera el build en /app/dist (no en /app/build como create-react-app)
RUN npm run build

# ── ETAPA 2: Servidor ────────────────────────────────────────────────────────
# Servimos el build estático con Nginx (imagen mucho más ligera)
FROM nginx:alpine

# Copiamos el resultado del build al directorio de Nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Configuración de Nginx para que React Router funcione correctamente
# Sin esto, al refrescar una ruta como /dashboard da 404
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
