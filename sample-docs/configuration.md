# CloudSphere Configuration Guide

CloudSphere uses a declarative YAML configuration file (`cloudsphere.config.yaml`) or environment variables for zero-config deployments.

## Core Settings

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `cluster.name` | String | `default-cluster` | The global identifier for this deployment node |
| `cluster.heartbeat_interval` | Number | `5000` | Health check heartbeat interval in milliseconds |
| `network.bind_address` | String | `0.0.0.0` | Network interface to bind the API server |
| `network.port` | Number | `8080` | Primary REST and GraphQL port |
| `security.enable_tls` | Boolean | `false` | Enables HTTPS/TLS termination |
| `security.cert_path` | String | `null` | Path to PEM-encoded certificate chain |

## Environment Variables

You can override any YAML setting using uppercase environment variables prefixed with `CLOUD_`:

```bash
# Override cluster name
export CLOUD_CLUSTER_NAME="production-us-west"

# Set authentication token
export CLOUD_AUTH_SECRET="your-super-secret-token-32chars"

# Set custom telemetry endpoint
export CLOUD_TELEMETRY_URL="https://metrics.example.com/v1"
```

## Database Connection Pooling

CloudSphere supports PostgreSQL, MySQL, and SQLite. For PostgreSQL, configure connection pools inside the `database` block:

```yaml
database:
  driver: "postgres"
  host: "db.internal.example.com"
  port: 5432
  user: "cloudsphere"
  password: "${DB_PASSWORD}"
  max_connections: 25
  idle_timeout: 30000
```
