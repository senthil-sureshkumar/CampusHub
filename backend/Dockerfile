FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd --system --no-create-home appuser \
 && mkdir -p /data/uploads && chown appuser /data/uploads
ENV UPLOAD_DIR=/data/uploads
VOLUME /data/uploads
COPY --from=build /app/target/triumph-backend-*.jar app.jar
USER appuser
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
