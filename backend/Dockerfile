FROM node:20-alpine

WORKDIR /app

# Copiar solo los archivos de dependencias primero
# Así Docker cachea esta capa y no reinstala si solo cambia el código
COPY package*.json ./

RUN npm install

# Copiar el resto del código fuente
COPY . .

# Crear directorio de logs
RUN mkdir -p logs

EXPOSE 3001

CMD ["npm", "start"]
