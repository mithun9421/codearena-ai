FROM alpine:3.21

RUN apk add --no-cache gcc musl-dev

RUN addgroup -S sandbox && adduser -S sandbox -G sandbox

RUN mkdir -p /sandbox && chown sandbox:sandbox /sandbox

USER sandbox
WORKDIR /sandbox

HEALTHCHECK NONE
