# Development Dockerfile for TenantFlow Web
FROM node:20-alpine

WORKDIR /app

# Install dependencies for native modules
RUN apk add --no-cache libc6-compat

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for development)
RUN npm ci

# Copy source code
COPY . .

# Expose Next.js dev server port
EXPOSE 3000

# Start development server
CMD ["npm", "run", "dev"]
