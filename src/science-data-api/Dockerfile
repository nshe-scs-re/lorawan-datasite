FROM node:22.23.5-alpine

WORKDIR /app

# build tools for better-sqlite3 if needed
RUN apk add --no-cache python3 make g++

COPY package*.json ./

RUN npm ci

COPY . .

EXPOSE 3001

CMD ["node", "server.js"]