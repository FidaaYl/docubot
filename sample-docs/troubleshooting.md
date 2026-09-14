# CloudSphere Troubleshooting & FAQ

This guide details common error messages, root causes, and verified solutions.

## Error: "EADDRINUSE: Port 8080 already allocated"

### Cause
Another process (such as a previous instance of CloudSphere or an active web server) is already listening on port 8080.

### Solution
1. Find the process holding the port:
   ```bash
   lsof -i :8080
   # or on Windows:
   netstat -ano | findstr :8080
   ```
2. Kill the conflicting process or change CloudSphere's port:
   ```bash
   export CLOUD_NETWORK_PORT=8090
   cloudsphere start
   ```

## Error: "HandshakeTimeoutError: Heartbeat timeout exceeded"

### Cause
The worker node was unable to reach the master coordinator within the configured `cluster.heartbeat_interval` (default 5000ms). This commonly occurs during high network latency or firewall drops.

### Solution
- Check that firewall rules allow UDP and TCP traffic on port 9090 between cluster nodes.
- Increase the heartbeat interval in `cloudsphere.config.yaml`:
  ```yaml
  cluster:
    heartbeat_interval: 15000 # 15 seconds
  ```

## How do I reset the admin password?

If you lose access to the administrative dashboard:
1. Stop the daemon:
   ```bash
   cloudsphere stop
   ```
2. Run the credential recovery command:
   ```bash
   cloudsphere auth reset-admin --generate-token
   ```
3. A temporary single-use login URL and recovery token will be printed to stdout. Use this token within 15 minutes.
