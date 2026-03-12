#!/usr/bin/env node

import DefaultLogger, { type Logger } from "./logger.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import YepCodeMcpServer from "./server.js";
import { getVersion } from "./utils.js";

const logger: Logger = new DefaultLogger("StdioServer", { logsToStderr: true });

const main = async (): Promise<void> => {
  let tools: string[] | undefined;
  let runCodeCleanup = false;
  let skipCodingRules = false;
  if (process.env.YEPCODE_MCP_OPTIONS) {
    const mcpOptions = process.env.YEPCODE_MCP_OPTIONS.split(",");
    runCodeCleanup = mcpOptions.includes("runCodeCleanup");
    skipCodingRules = mcpOptions.includes("skipCodingRules");
  }
  if (process.env.YEPCODE_MCP_TOOLS) {
    tools = process.env.YEPCODE_MCP_TOOLS.split(",").map((tool) => tool.trim());
  }

  // Check if running in test mode without API token
  const isTestMode = !process.env.YEPCODE_API_TOKEN && process.env.IFLOW_TEST_MODE === "true";
  
  // For test mode, provide a minimal valid token format for MCP server validation
  // This token has the correct format but won't work with real YepCode API calls
  // clientId format: sa-{teamId}-{8 chars hex}
  const config = isTestMode ? { 
    apiToken: "sk-c2EtdGVzdC10ZWFtLWlkLTEyMzQ1Njc4OnRlc3QtY2xpZW50LXNlY3JldA==",
    teamId: "test-team-id-12345678"
  } : {};

  const server = new YepCodeMcpServer(
    config,
    { logsToStderr: true, tools, runCodeCleanup, skipCodingRules }
  );
  try {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    logger.info(`@yepcode/mcp-server v${getVersion()} successfully started`);

    // Handle process termination
    process.on("SIGINT", async () => {
      logger.info("Received SIGINT, shutting down");
      await server.close();
      process.exit(0);
    });

    process.on("SIGTERM", async () => {
      logger.info("Received SIGTERM, shutting down");
      await server.close();
      process.exit(0);
    });
  } catch (error) {
    logger.error("Failed to start server:", error as Error);
    process.exit(1);
  }
};

main().catch((error) => {
  logger.error("Error running server", error);
});

export default main;