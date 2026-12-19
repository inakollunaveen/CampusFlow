# syntax=docker/dockerfile:1

# =============================================================================
# Stage 1: Build React/Vite frontend and bundle server.ts for Node.js runtime
# =============================================================================
FROM node:22-bookworm-slim AS frontend-builder

WORKDIR /app

# Note: This repository uses bun.lock (no package-lock.json), so npm install
# is used instead of npm ci.
COPY package.json ./
RUN npm install --no-audit --no-fund --legacy-peer-deps

COPY index.html vite.config.ts tsconfig.json server.ts ./
COPY src ./src

# Build static SPA assets into /app/dist
RUN npm run build

# Bundle server.ts into a standalone ESM file (externalizing npm dependencies)
# so the runtime image does not need tsx or devDependencies.
RUN ./node_modules/.bin/esbuild server.ts \
    --bundle \
    --platform=node \
    --format=esm \
    --packages=external \
    --outfile=server.mjs


# =============================================================================
# Stage 2: Build Spring Boot 3.4.2 backend with Maven & Java 21
# =============================================================================
FROM maven:3.9.9-eclipse-temurin-21 AS backend-builder

WORKDIR /build

# Copy pom.xml first to leverage Docker layer caching for Maven dependencies
COPY CampusFlow/backend/pom.xml ./pom.xml
RUN mvn -B -DskipTests dependency:go-offline

COPY CampusFlow/backend/src ./src
RUN mvn -B -DskipTests clean package && \
    JAR_PATH="$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*.original' ! -name '*-plain.jar' | head -n 1)" && \
    test -n "$JAR_PATH" && \
    cp "$JAR_PATH" /build/campusflow-backend.jar


# =============================================================================
# Stage 3: Production runtime with Java 21 JRE + Node.js 22
# =============================================================================
FROM eclipse-temurin:21-jre-jammy AS runtime

WORKDIR /app

# Install Node.js 22 LTS and CA certificates (required for TLS MySQL connections)
RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl gnupg && \
    mkdir -p /etc/apt/keyrings && \
    curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
      | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg && \
    echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" \
      > /etc/apt/sources.list.d/nodesource.list && \
    apt-get update && \
    apt-get install -y --no-install-recommends nodejs && \
    apt-get purge -y --auto-remove gnupg && \
    rm -rf /var/lib/apt/lists/* && \
    node -v && java -version

# Install production-only Node dependencies for server.mjs
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && \
    npm cache clean --force

# Copy built frontend assets and bundled Express server
COPY --from=frontend-builder /app/dist ./dist
COPY --from=frontend-builder /app/server.mjs ./server.mjs

# Copy compiled Spring Boot executable JAR
COPY --from=backend-builder /build/campusflow-backend.jar ./campusflow-backend.jar

# Copy startup script, normalize line endings in case committed from Windows, and mark executable
COPY start.sh ./start.sh
RUN sed -i 's/\r$//' /app/start.sh && \
    chmod +x /app/start.sh && \
    mkdir -p /app/uploads

# Production defaults (override via Render Environment Variables)
ENV NODE_ENV=production \
    PORT=10000 \
    SERVER_PORT=8080 \
    CAMPUSFLOW_SPRING_URL=http://127.0.0.1:8080 \
    FILE_UPLOAD_DIR=/app/uploads \
    JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=55.0 -Djava.security.egd=file:/dev/./urandom"

# Only document the public Express port (Spring Boot stays internal on 127.0.0.1:8080)
EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 10000) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["/app/start.sh"]
