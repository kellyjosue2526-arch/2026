# ============================================================
# Dockerfile - Backend (Node + Express + Prisma)
# ============================================================
FROM node:20-alpine

RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

EXPOSE 4000

# Sin migraciones versionadas en este MVP: sincroniza el schema y arranca.
CMD ["sh", "-c", "mkdir -p src/uploads && npx prisma db push && node src/index.js"]
