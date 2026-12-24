FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN npm run test:server && npm test -- --runInBand && npm run typecheck && npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit && npm cache clean --force
COPY server.js server-seo.js project-chat.js ./
COPY src/projectChat/knowledge.json src/projectChat/rules.js ./src/projectChat/
COPY src/seo/siteMeta.json ./src/seo/siteMeta.json
COPY --from=build /app/build ./build
USER node
EXPOSE 8080
CMD ["node", "server.js"]
