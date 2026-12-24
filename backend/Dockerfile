FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat
COPY package.json package-lock.json ./

FROM base AS build
RUN npm ci --ignore-scripts --no-fund --no-audit
COPY prisma/schema.prisma prisma/schema.prisma
RUN ./node_modules/.bin/prisma generate
COPY tsconfig.json ./
COPY src ./src
COPY tests/mail.test.cjs tests/mail.test.cjs
RUN npm run build && node --test tests/mail.test.cjs

FROM base AS runtime
ENV NODE_ENV=production PORT=8080
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit && npm cache clean --force
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
