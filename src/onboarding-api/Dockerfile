FROM golang:1.27.5-alpine

WORKDIR /app

# Nick fixed startup: build the existing Go onboarding API as a container service.
COPY . .
RUN go build -o /onboarding-api .

EXPOSE 8081

CMD ["/onboarding-api"]