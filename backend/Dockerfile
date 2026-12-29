# Run from the repository root with docker build -f backend/Dockerfile .
FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY backend/gradlew backend/build.gradle backend/settings.gradle ./
COPY backend/gradle gradle
COPY backend/src/main src/main
COPY --from=ui /ui/dist/ src/main/resources/static/
RUN ./gradlew bootJar --no-daemon --console=plain

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar
USER 1000
EXPOSE 8080
CMD ["java", "-XX:MaxRAMPercentage=60", "-jar", "app.jar"]
