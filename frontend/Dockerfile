# ============================================================
# Dockerfile - Frontend (Vite dev server)
# Para produccion real se recomienda un build estatico servido
# por nginx, pero para este MVP basta con el dev server de Vite
# expuesto en el contenedor.
# ============================================================
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
