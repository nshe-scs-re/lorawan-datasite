# Stage 1: Build the frontend
FROM node:22.23.5-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve the frontend
FROM nginx:1.30.8-alpine

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80