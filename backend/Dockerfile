# Run from the repository root with docker build -f backend/Dockerfile .
FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM azul/zulu-openjdk:27 AS build
WORKDIR /app
COPY backend/gradlew backend/build.gradle backend/settings.gradle ./
COPY backend/gradle gradle
COPY backend/src/main src/main
COPY --from=ui /ui/dist/ src/main/resources/static/
RUN ./gradlew bootJar --no-daemon --console=plain

FROM azul/zulu-openjdk:27-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar
USER 1000
EXPOSE 8080
# Leave room for native memory and file cache in 512 MiB. Limit JIT compilation
# to C1 for this low-traffic service, trading peak throughput for lower overhead.
CMD ["java", "-Xmx192m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-jar", "app.jar"]
