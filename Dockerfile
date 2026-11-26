# syntax=docker/dockerfile:1

# --- 1. Frontend (Vue/Vite) ---
FROM node:22-alpine AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY frontend/ ./
RUN npm run build

# --- 2. Backend (Spring Boot) — copies ../frontend/dist into static/ ---
FROM maven:3.9-eclipse-temurin-25 AS backend
WORKDIR /build
COPY backend/pom.xml backend/pom.xml
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -f backend/pom.xml dependency:go-offline
COPY backend/src backend/src
COPY --from=frontend /build/frontend/dist frontend/dist
RUN --mount=type=cache,target=/root/.m2 mvn -B -f backend/pom.xml -DskipTests package \
 && cp backend/target/backend-*.jar /build/app.jar

# --- 3. Runtime ---
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=backend /build/app.jar app.jar
ENV IMAGE_PATH=/images \
    SPRING_PROFILES_ACTIVE=prod
VOLUME /images
EXPOSE 9666
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
