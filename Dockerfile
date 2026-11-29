FROM node:24-alpine AS frontend-build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY scripts/build.mts scripts/build.mts
COPY frontend/ frontend/
RUN npm run build

FROM nginx:alpine AS frontend
RUN rm -rf /usr/share/nginx/html/*
COPY --from=frontend-build /app/dist/ /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

FROM python:3.15-alpine AS supporting
WORKDIR /app
COPY backend/supporting/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/supporting/ .
CMD ["python", "app.py"]

FROM python:3.15-slim AS core
WORKDIR /app
COPY backend/core/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/core/ .
CMD ["python", "main.py"]
