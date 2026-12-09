import { LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/sdk/types.js";
import { PORTFOLIO_TOOLS, READ_ONLY, SITE_URL } from "../src/portfolioInfo.js";

export const SERVER_INFO = {
  name: "raunak-garhyan-portfolio",
  title: "Raunak Garhyan Portfolio",
  version: "1.0.0",
  websiteUrl: SITE_URL,
};
export const CARD_PATH = "/.well-known/mcp/server-card.json";
export const MCP_PATH = "/mcp";
export const SERVER_CAPABILITIES = { tools: {} };
export const TOOL_DEFINITIONS = PORTFOLIO_TOOLS.map(({ name, description }) => ({
  name,
  description,
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: READ_ONLY,
}));
export const SERVER_CARD = {
  ...SERVER_INFO,
  description: "Read public information and browse selected design projects from Raunak Garhyan’s portfolio.",
  protocolVersion: LATEST_PROTOCOL_VERSION,
  transport: { type: "streamable-http", endpoint: SITE_URL + MCP_PATH },
  capabilities: SERVER_CAPABILITIES,
  tools: TOOL_DEFINITIONS,
};
