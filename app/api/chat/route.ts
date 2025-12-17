import { mastra } from "@/src/mastra";
import { toAISdkFormat } from "@mastra/ai-sdk";
import { convertMessages } from "@mastra/core/agent";
import { createUIMessageStreamResponse } from "ai";
import { NextResponse } from "next/server";

const myAgent = mastra.getAgent("emailAgent");

export async function POST(req: Request) {
  const { messages } = await req.json();

  const stream = await myAgent.stream(messages, {
    memory: {
      thread: "example-email-user-id",
      resource: "email-chat",
    },
  });

  return createUIMessageStreamResponse({
    stream: toAISdkFormat(stream, { from: "agent" }),
  });
}

export async function GET() {
  const memory = await myAgent.getMemory();
  const response = await memory?.query({
    threadId: "example-email-user-id",
    resourceId: "email-chat",
  });

  const uiMessages = convertMessages(response?.uiMessages ?? []).to("AIV5.UI");
  return NextResponse.json(uiMessages);
}
