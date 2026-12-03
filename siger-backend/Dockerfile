FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update -y \
	&& apt-get install -y openssl postgresql-client \
	&& rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts tsconfig*.json nest-cli.json ./

RUN npm install

COPY src ./src

ENV DATABASE_URL="postgresql://siger_user:siger_pass@postgres:5432/gandynamic_db"

RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "dist/src/main.js"]
