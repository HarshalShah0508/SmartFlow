# Development: Vite dev server with hot reload (used by n8n/compose.yaml).
FROM node:22-alpine AS dev
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]

# Production build: settings are baked in at build time.
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_WEBHOOK_URL
ARG VITE_BUSINESS_NAME=SmartFlow
ARG VITE_SERVICE_CATEGORIES="Website Development,Digital Marketing,Consulting,Other"
ENV VITE_WEBHOOK_URL=$VITE_WEBHOOK_URL \
    VITE_BUSINESS_NAME=$VITE_BUSINESS_NAME \
    VITE_SERVICE_CATEGORIES=$VITE_SERVICE_CATEGORIES
RUN test -n "$VITE_WEBHOOK_URL" || (echo "VITE_WEBHOOK_URL build arg is required" && exit 1)
RUN npm run build

# Production: static files served by nginx.
FROM nginx:1.27-alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
