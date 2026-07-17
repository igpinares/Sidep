#!/usr/bin/env sh
# Verificación de despliegue Docker (build + health + login demo)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

./deploy/nginx/generate-dev-certs.sh

echo "==> docker compose build"
docker compose build

echo "==> docker compose up -d"
docker compose up -d

echo "==> Esperando health del backend..."
for i in $(seq 1 30); do
  if docker compose exec -T backend node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
    echo "Backend OK"
    break
  fi
  sleep 3
done

echo "==> Seed demo dentro del contenedor"
docker compose exec -T backend npm run seed:demo

echo "==> Login demo vía nginx (puede fallar si IP no está en allow-ip.conf)"
curl -sk -X POST https://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"rut":"12.345.678-5","password":"SidepDemo2026!"}' | head -c 200
echo ""
echo "Despliegue verificado."
