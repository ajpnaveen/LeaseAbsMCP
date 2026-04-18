import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const dateRangeSchema = z.object({
  startDate: z.string().datetime({ offset: true }),
  endDate: z.string().datetime({ offset: true }),
});

const pendingStatus = "PENDING_REVIEW";
const extractionNeededStatus = "EXTRACTION_NEEDED";

/**
 * Mock data from staging.leaseAbstraction.
 * Replace this data access layer with GraphQL + Okta auth later.
 */
const mockLeases = [
  {
    leaseId: "LA-1001",
    market: "Seattle",
    status: pendingStatus,
    needsExtraction: false,
    reviewDueAt: "2026-04-10T15:00:00.000Z",
    address: "100 Pike St, Seattle, WA",
  },
  {
    leaseId: "LA-1002",
    market: "Seattle",
    status: extractionNeededStatus,
    needsExtraction: true,
    reviewDueAt: "2026-04-11T16:30:00.000Z",
    address: "220 Union St, Seattle, WA",
  },
  {
    leaseId: "LA-1003",
    market: "Austin",
    status: pendingStatus,
    needsExtraction: true,
    reviewDueAt: "2026-04-12T12:15:00.000Z",
    address: "450 Congress Ave, Austin, TX",
  },
  {
    leaseId: "LA-1004",
    market: "Austin",
    status: "COMPLETED",
    needsExtraction: false,
    reviewDueAt: "2026-04-12T09:00:00.000Z",
    address: "10 W 6th St, Austin, TX",
  },
  {
    leaseId: "LA-1005",
    market: "Denver",
    status: pendingStatus,
    needsExtraction: false,
    reviewDueAt: "2026-04-13T10:00:00.000Z",
    address: "900 16th St, Denver, CO",
  },
];

function isWithinRange(isoDate, dateRange) {
  const value = new Date(isoDate).getTime();
  const start = new Date(dateRange.startDate).getTime();
  const end = new Date(dateRange.endDate).getTime();
  return value >= start && value <= end;
}

function getPendingLeases(dateRange) {
  return mockLeases.filter(
    (lease) => lease.status === pendingStatus && isWithinRange(lease.reviewDueAt, dateRange),
  );
}

function getPendingLeasesByMarket(dateRange, market) {
  return mockLeases.filter(
    (lease) =>
      lease.status === pendingStatus &&
      lease.market.toLowerCase() === market.toLowerCase() &&
      isWithinRange(lease.reviewDueAt, dateRange),
  );
}

function getExtractionNeededByMarket(dateRange, market) {
  return mockLeases.filter(
    (lease) =>
      lease.needsExtraction &&
      lease.market.toLowerCase() === market.toLowerCase() &&
      isWithinRange(lease.reviewDueAt, dateRange),
  );
}

const server = new McpServer({
  name: "lease-abstraction-mcp",
  version: "0.1.0",
  description: "MCP server for querying staging.leaseAbstraction records",
});

server.tool(
  "getPendingLeases",
  "Get all lease abstractions pending review in a date range.",
  {
    dateRange: dateRangeSchema,
  },
  async ({ dateRange }) => {
    const rows = getPendingLeases(dateRange);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              querySource: "mock-staging.leaseAbstraction",
              count: rows.length,
              leases: rows,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.tool(
  "getPendingLeasesByMarket",
  "Get pending lease abstractions in a date range for a specific market.",
  {
    dateRange: dateRangeSchema,
    market: z.string().min(1),
  },
  async ({ dateRange, market }) => {
    const rows = getPendingLeasesByMarket(dateRange, market);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              querySource: "mock-staging.leaseAbstraction",
              market,
              count: rows.length,
              leases: rows,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.tool(
  "getExtractionNeededByMarket",
  "Get extraction-needed leases in a date range for a market.",
  {
    dateRange: dateRangeSchema,
    market: z.string().min(1),
  },
  async ({ dateRange, market }) => {
    const rows = getExtractionNeededByMarket(dateRange, market);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              querySource: "mock-staging.leaseAbstraction",
              market,
              count: rows.length,
              extractionNeeded: rows.length > 0,
              leases: rows,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Failed to start MCP server:", error);
  process.exit(1);
});
