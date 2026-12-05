# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@12.4.2 --activate

FROM base AS build
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile --filter @mini-library/api...

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN pnpm --filter @mini-library/shared build
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public" \
  pnpm --filter @mini-library/api prisma:generate
RUN pnpm --filter @mini-library/api build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm --filter @mini-library/api --prod --legacy deploy /prod/api
RUN cp -r /app/apps/api/dist /prod/api/dist \
  && rm -rf /prod/api/node_modules/@mini-library/shared/dist \
  && cp -r /app/packages/shared/dist /prod/api/node_modules/@mini-library/shared/dist

FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY --from=build --chown=node:node /prod/api ./

USER node
EXPOSE 3001

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3001) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/main.js"]
