# Builds the API into one file, then copies only that file into a smaller image to run.
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY gradlew build.gradle settings.gradle ./
COPY gradle gradle
COPY src src
RUN ./gradlew bootJar --no-daemon --console=plain

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar
# Not an administrator inside the container, in case the app is ever broken into.
USER 1000
EXPOSE 8080
CMD ["java", "-XX:MaxRAMPercentage=60", "-jar", "app.jar"]
