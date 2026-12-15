# Node runtime for the Express server (serves the static site + /api endpoints)
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Cloud Run injects PORT (default 8080); server.ts listens on it.
ENV PORT=8080
EXPOSE 8080

CMD ["npm", "start"]
