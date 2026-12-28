FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends git python3 ca-certificates && rm -rf /var/lib/apt/lists/*
COPY actualizador.py /app/actualizador.py
CMD ["python3", "-I", "/app/actualizador.py"]
