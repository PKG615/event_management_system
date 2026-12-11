FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV NODE_ENV=production
# Mount a persistent volume at /app/uploads, or move uploads to object storage.
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 4000
CMD ["npx", "tsx", "src/server.ts"]
