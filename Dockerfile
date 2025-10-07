# ===============================
# 🧩 Stage 1: Build
# ===============================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build the NestJS app
RUN npm run build

# ===============================
# 🚀 Stage 2: Run
# ===============================
FROM node:20-alpine AS runner

WORKDIR /app

# Copy built files and package info
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy .env file
COPY .env .env

# Expose NestJS app port
EXPOSE 9000

# Run the app
CMD ["node", "dist/main.js"]
