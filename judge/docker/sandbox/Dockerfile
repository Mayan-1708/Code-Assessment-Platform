FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    g++ \
    openjdk-17-jdk-headless \
    ca-certificates \
    bash \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace
