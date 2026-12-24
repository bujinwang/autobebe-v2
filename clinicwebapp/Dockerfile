# Build stage
FROM node:18-alpine as build

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy app source
COPY . .

# Build the app
ENV GENERATE_SOURCEMAP=false
# Keep webpack inside the Colima VM's memory budget during local builds.
ENV NODE_OPTIONS=--max-old-space-size=2048
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm install --legacy-peer-deps --production

# Copy the server and the SEO head builder it requires at runtime
COPY server.js server-seo.js project-chat.js ./
COPY src/projectChat/knowledge.json src/projectChat/rules.js ./src/projectChat/
COPY src/seo/siteMeta.json ./src/seo/siteMeta.json

# Copy build files from the build stage
COPY --from=build /app/build ./build

# Set environment variables
ENV NODE_ENV=production
ENV PORT=8080

# Expose port
EXPOSE 8080

# Run the server
CMD ["node", "server.js"]
