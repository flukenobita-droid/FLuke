FROM node:18-alpine

WORKDIR /app

# Copy backend
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --only=production

COPY backend/ ./backend/

# Copy frontend build
COPY frontend/build ./frontend/build/

# Create uploads directory
RUN mkdir -p backend/uploads backend/data backend/backups

EXPOSE 5000

ENV NODE_ENV=production

CMD ["node", "backend/src/server.js"]
