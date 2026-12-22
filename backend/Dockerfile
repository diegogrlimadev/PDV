# Build da aplicação Spring Boot do PDV (Java 21, Maven Wrapper).
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Baixa as dependências primeiro, para aproveitar o cache do Docker
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q dependency:go-offline

COPY src ./src
RUN ./mvnw -q package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
