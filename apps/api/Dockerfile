# Development Dockerfile for TenantFlow API
FROM node:20-alpine

WORKDIR /app

# Install dependencies for native modules and Prisma
RUN apk add --no-cache libc6-compat openssl

# Copy package files and Prisma schema
COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including devDependencies for development)
RUN npm ci

# Generate Prisma client
RUN npx prisma generate

# Copy source code
COPY . .

# Expose NestJS dev server port
EXPOSE 3001

# Start development server with watch mode
CMD ["npm", "run", "dev"]
