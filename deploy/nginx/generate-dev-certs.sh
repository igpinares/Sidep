#!/usr/bin/env sh
set -e
CERT_DIR="$(dirname "$0")/certs"
mkdir -p "$CERT_DIR"
if [ ! -f "$CERT_DIR/cert.pem" ]; then
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout "$CERT_DIR/key.pem" \
    -out "$CERT_DIR/cert.pem" \
    -subj "/CN=sidep.local/O=SIDEP"
  echo "Certificados de desarrollo generados en $CERT_DIR"
else
  echo "Certificados ya existen en $CERT_DIR"
fi
