FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg chromium && rm -rf /var/lib/apt/lists/*
WORKDIR /render
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
