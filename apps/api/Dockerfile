FROM node:20-alpine AS base
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY prisma ./prisma/
RUN npm install -g npm@11 --no-audit --no-fund
RUN npm install --workspace=@cyberquest/api --include-workspace-root

# Generate Prisma client
RUN npx prisma generate

# Build
COPY apps/api ./apps/api
COPY tsconfig.base.json* ./
WORKDIR /app/apps/api
RUN npm run build

# Production image
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/api/dist ./dist
COPY --from=base /app/apps/api/package.json ./
COPY --from=base /app/prisma ./prisma
COPY --from=base /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=base /app/node_modules/@prisma ./node_modules/@prisma

EXPOSE 3000
CMD ["node", "dist/index.js"]
