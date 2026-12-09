import { PORTFOLIO_TOOLS, READ_ONLY } from "./portfolioInfo.js";

export async function registerPortfolioTools() {
  const context = document.modelContext ?? navigator.modelContext;
  if (typeof context?.registerTool !== "function") return;

  await Promise.allSettled(PORTFOLIO_TOOLS.map(async ({ name, description, read }) => {
    await context.registerTool({
      name,
      description,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: READ_ONLY,
      execute: async () => ({ content: [{ type: "text", text: JSON.stringify(read()) }] }),
    });
  }));
}
