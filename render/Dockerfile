FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg chromium && rm -rf /var/lib/apt/lists/*
# The graphics library starts a thread for every processor it sees, and each spins while it waits. A machine has one.
RUN printf '[Processor]\nThreadCount=1\n' > /usr/lib/chromium/SwiftShader.ini
WORKDIR /render
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
