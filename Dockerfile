FROM node:22-bookworm-slim

WORKDIR /app

COPY backend/package.json backend/package-lock.json ./backend/
RUN npm ci --prefix backend

COPY backend/src ./backend/src
COPY content ./content

ENV NODE_ENV=production
EXPOSE 3001

CMD ["npm", "--prefix", "backend", "start"]
