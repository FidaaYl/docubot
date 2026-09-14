# Getting Started with CloudSphere

Welcome to the CloudSphere Platform documentation. CloudSphere is a cloud orchestration and monitoring framework designed for distributed microservices.

## System Requirements
- Node.js 18.x or higher
- 4GB RAM minimum (8GB recommended for production nodes)
- Linux (Ubuntu 22.04+, Debian 12+), macOS 13+, or Windows 11 with WSL2
- Port 8080 open for API traffic, and port 9090 for telemetry streaming

## Quick Installation

To install the CloudSphere CLI globally, run the following command:

```bash
npm install -g @cloudsphere/cli
```

Verify your installation by checking the version:

```bash
cloudsphere --version
```

## Initializing Your First Cluster

Run the initialization wizard to configure your local cluster node:

```bash
cloudsphere init --cluster my-first-cluster --region us-east-1
```

This generates a `cloudsphere.config.yaml` file in your current working directory. You can customize your environment variables or attach downstream workers using this configuration.

## Starting the Service

To start the local daemon:

```bash
cloudsphere start --daemon
```

You can view the local control panel at `http://localhost:8080/dashboard`.
