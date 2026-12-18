# NutriAndes · imagen para Render (u otra plataforma con Docker)

# 1. Compilación de la interfaz (React + Vite)
FROM node:22-slim AS interfaz
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# En la versión publicada el perfil se guarda en el navegador de cada visitante.
ENV VITE_PERFIL_NAVEGADOR=1
RUN npm run build

# 2. Servidor (FastAPI + modelos)
FROM python:3.11-slim
# XGBoost necesita OpenMP (libgomp1).
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ backend/
COPY data/ data/
COPY frontend/src/recetas.json frontend/src/recetas.json
COPY train_models.py ./
# Los modelos se entrenan durante la construcción: no se publica ningún .joblib.
RUN python train_models.py
COPY --from=interfaz /app/frontend/dist frontend/dist

ENV NUTRI_PUBLICO=1 \
    PYTHONUNBUFFERED=1
EXPOSE 10000
# Render asigna el puerto en la variable PORT.
CMD ["sh", "-c", "uvicorn backend.web:app --host 0.0.0.0 --port ${PORT:-10000} --proxy-headers"]
