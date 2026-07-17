#Requires -Version 5.1
$certDir = Join-Path $PSScriptRoot "certs"
New-Item -ItemType Directory -Force -Path $certDir | Out-Null
$cert = Join-Path $certDir "cert.pem"
$key = Join-Path $certDir "key.pem"
if (-not (Test-Path $cert)) {
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 `
    -keyout $key -out $cert -subj "/CN=sidep.local/O=SIDEP"
  Write-Host "Certificados generados en $certDir"
} else {
  Write-Host "Certificados ya existen en $certDir"
}
