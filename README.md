# Lease Abstraction MCP Server (Node.js)

This project is an MCP server that exposes lease abstraction tools with mocked data for now.

Implemented tools:

- `getPendingLeases(dateRange)`
- `getPendingLeasesByMarket(dateRange, market)`
- `getExtractionNeededByMarket(dateRange, market)`

The server is built using the official MCP SDK and runs over stdio, so it can be connected directly to Claude Desktop.

## Azure-Oriented Architecture (for your later GraphQL hookup)

Recommended production path:

- Host GraphQL behind **Azure API Management**.
- Store secrets/token bootstrap values in **Azure Key Vault**.
- Run this MCP server in **Azure Container Apps** or **Azure App Service**.
- Use managed identity for Key Vault access.
- Pass Okta access token in GraphQL `Authorization: Bearer <token>`.

## Setup

1. Install dependencies:

```bash
npm install
```

2. (Optional) Copy environment file:

```bash
copy .env.example .env
```

3. Start MCP server:

```bash
npm start
```

## Claude Desktop MCP config

Add this to Claude Desktop MCP config (adjust path if needed):

```json
{
  "mcpServers": {
    "lease-abstraction": {
      "command": "node",
      "args": [
        "c:/Users/navee/JobSearch/CodeProjects/LeaseAbsMCP/src/index.js"
      ]
    }
  }
}
```

After saving config, restart Claude Desktop. You should see the three tools.

## Tool Input Formats

### 1) `getPendingLeases`

```json
{
  "dateRange": {
    "startDate": "2026-04-10T00:00:00.000Z",
    "endDate": "2026-04-14T23:59:59.000Z"
  }
}
```

### 2) `getPendingLeasesByMarket`

```json
{
  "dateRange": {
    "startDate": "2026-04-10T00:00:00.000Z",
    "endDate": "2026-04-14T23:59:59.000Z"
  },
  "market": "Seattle"
}
```

### 3) `getExtractionNeededByMarket`

```json
{
  "dateRange": {
    "startDate": "2026-04-10T00:00:00.000Z",
    "endDate": "2026-04-14T23:59:59.000Z"
  },
  "market": "Austin"
}
```

## Where to plug in GraphQL later

In `src/index.js`, replace the `mockLeases` + filter functions with:

- GraphQL request calls to your endpoint.
- Okta token retrieval (env var, or Key Vault integration).
- Mapping GraphQL response fields to tool output shape.
