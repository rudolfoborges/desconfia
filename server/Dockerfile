# The server and the migrations in the same image: Railway runs "flyway migrate" before each version goes live.
FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /desconfia .

FROM flyway/flyway:13.15-alpine
COPY migrations /flyway/sql
COPY --from=build /desconfia /usr/local/bin/desconfia
ENTRYPOINT []
CMD ["desconfia"]
