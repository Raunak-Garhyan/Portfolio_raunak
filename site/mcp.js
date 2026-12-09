import express from "express";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError } from "@modelcontextprotocol/sdk/types.js";
import { PORTFOLIO_TOOLS, SITE_URL } from "../src/portfolioInfo.js";
import { SERVER_CAPABILITIES, SERVER_INFO, TOOL_DEFINITIONS } from "./serverCard.js";

export const mcp = express.Router();
const tools = new Map(PORTFOLIO_TOOLS.map((tool) => [tool.name, tool]));

mcp.use((request, response, next) => {
  response.set("Cache-Control", "no-store");
  const origin = request.get("Origin");
  const host = request.get("Host") ?? "";
  const sameLocalOrigin = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && origin === `http://${host}`;
  if (origin && origin !== SITE_URL && origin !== "https://www.raunakgarhyan.com" && !sameLocalOrigin) {
    response.status(403).json({ jsonrpc: "2.0", error: { code: -32000, message: "Origin not allowed." }, id: null });
    return;
  }
  next();
});

mcp.post("/", express.json({ limit: "64kb" }), async (request, response) => {
  const server = new Server(SERVER_INFO, { capabilities: SERVER_CAPABILITIES });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOL_DEFINITIONS }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const tool = tools.get(params.name);
    if (!tool || Object.keys(params.arguments ?? {}).length) {
      throw new McpError(ErrorCode.InvalidParams, "Use a listed portfolio tool with no arguments.");
    }
    return { content: [{ type: "text", text: JSON.stringify(tool.read()) }] };
  });

  const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
  try {
    await server.connect(transport);
    await transport.handleRequest(request, response, request.body);
  } finally {
    await server.close();
  }
});

mcp.all("/", (_request, response) => {
  response.set("Allow", "POST").status(405).json({
    jsonrpc: "2.0", error: { code: -32000, message: "Use POST for this stateless MCP endpoint." }, id: null,
  });
});

mcp.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ jsonrpc: "2.0", error: { code: -32700, message: "Invalid JSON." }, id: null });
  }
  if (error.type === "entity.too.large") {
    return response.status(413).json({ jsonrpc: "2.0", error: { code: -32600, message: "Request body is too large." }, id: null });
  }
  return next(error);
});
