#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
echo "Building EstateHub CRM API..."
./mvnw -q -DskipTests package
echo "Starting API at http://localhost:8080/api"
echo "Swagger UI: http://localhost:8080/swagger-ui.html"
exec java -jar target/real-estate-crm.jar
