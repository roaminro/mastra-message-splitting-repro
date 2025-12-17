import { createTool } from "@mastra/core";
import { Agent } from "@mastra/core/agent";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";
import z from "zod";

export const emailAgent = new Agent({
  name: "email-agent",
  model: "openrouter/openai/gpt-4o-mini",
  instructions: "You are a helpful assistant that can send emails.",
  memory: new Memory(),
  tools: {
    sendEmail: createTool({
      id: "sendEmail",
      description: "Send an email (requires user confirmation)",
      inputSchema: z.object({
        to: z.string(),
        subject: z.string(),
        body: z.string(),
      }),
      // No execute function - client-side tool
    }),
  },
});
