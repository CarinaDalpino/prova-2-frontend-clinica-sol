FROM node:25

WORKDIR /app

# dependências instaladas EM TEMPO DE BUILD; o código vem do bind mount do compose
COPY package*.json ./
RUN npm install

# cada container define o seu próprio "command:" no docker-compose.yml
