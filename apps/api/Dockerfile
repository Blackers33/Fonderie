# Étape 1 : build
FROM node:24-slim AS build
WORKDIR /repo
# Active pnpm dans la version fixée par "packageManager"
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @workspace/api build
# Extrait l'API avec ses seules dépendances de prod, dans /prod/api
RUN pnpm --filter @workspace/api deploy --prod --legacy /prod/api

# Étape 2 : image livrée
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /prod/api/node_modules ./node_modules
COPY --from=build /repo/apps/api/dist/main.js ./main.js
# Le process ne tourne pas en root
USER node
EXPOSE 3001
CMD ["node", "main.js"]