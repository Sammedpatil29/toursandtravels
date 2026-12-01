# ---------- Stage 1: Build Angular app ----------
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build production Angular files
RUN npm run build -- --configuration production

# ---------- Stage 2: Nginx ----------
FROM nginx:alpine

# Remove default nginx files
RUN rm -rf /usr/share/nginx/html/*

# Copy Nginx SPA config and Angular browser build output
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/browser /usr/share/nginx/html

# Internal container port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
