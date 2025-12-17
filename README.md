# Mastra Agent Message Splitting Issue Reproduction

This repository demonstrates an issue with Mastra agents when implementing "human-in-the-loop" tool confirmation, as described in the [Vercel AI SDK cookbook](https://ai-sdk.dev/cookbook/next/human-in-the-loop#intercept-tool-call).

## The Issue

When using a Mastra agent with client-side tool execution (omitting the `execute` function to pause for user confirmation), Mastra creates duplicate messages in the database:

1. **First message**: Contains the tool call without a result (incomplete assistant message)
2. **Second message**: Created with `__split-1` suffix containing the final response after tool execution

**Expected behavior**: The agent should update the existing incomplete message rather than creating a new one with the `__split-1` suffix.

**Actual behavior**: Both messages are stored and returned from the database, with the original incomplete message becoming redundant.

## Problem Details

- The Vercel AI SDK handles this scenario using the `originalMessages` parameter in `createMessageStream`, which tells the SDK there's an incomplete assistant message to continue
- When using Mastra agents, the `originalMessages` parameter has no effect (neither on `createMessageStream` nor `stream.toUIMessageStream`)
- Mastra appears to handle message history internally and ignores parameters like `generateId` and `generateMessageId`
- This results in message duplication in the database with the `__split-1` suffix pattern

## Setup

This is a Next.js app using:
- **Mastra** for agent management and memory
- **AI SDK v5** (`useChat` hook) for the frontend chat interface
- **LibSQL** for message persistence
- **OpenRouter** for LLM access

### Key Files

- `app/page.tsx` - Frontend chat interface using `useChat` hook with `onToolCall` to intercept tool calls
- `app/api/chat/route.ts` - API route that streams agent responses and fetches message history
- `src/mastra/agents/email-agent.ts` - Mastra agent with a client-side `sendEmail` tool (no `execute` function)
- `src/mastra/index.ts` - Mastra configuration with LibSQL storage

## How It Works

1. **Agent Setup**: The `emailAgent` has a `sendEmail` tool without an `execute` function, making it a client-side tool that requires user confirmation

2. **Frontend Flow**:
   - Uses `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls` to pause when tool calls need confirmation
   - `onToolCall` intercepts the tool call and adds the output via `addToolOutput`
   - This triggers another request to continue the conversation

3. **Backend Flow**:
   - Streams agent responses using `myAgent.stream()`
   - Converts to AI SDK format with `toAISdkFormat()`
   - Stores messages in LibSQL via Mastra's memory system

4. **The Problem**:
   - After `addToolOutput` is called, the agent creates a new message with the `__split-1` suffix
   - The original message (with tool call but no result) remains in the database
   - When fetching messages via `GET /api/chat`, both messages are returned

## Steps to Reproduce

### Prerequisites

- Node.js 18+ and pnpm installed
- OpenRouter API key (or configure another OpenAI-compatible provider)

### Installation

```bash
# Install dependencies
pnpm install

# Set up environment variables
echo "OPENROUTER_API_KEY=your_api_key_here" > .env.local
```

### Run the Application

```bash
# Start the development server
pnpm dev
```

Navigate to `http://localhost:3000`

### Reproduce the Issue

1. **Send a message** that triggers the email tool:
   ```
   Send an email to john@example.com with subject "Hello" and body "Test message"
   ```

2. **Observe the flow**:
   - The agent generates a tool call for `sendEmail`
   - The frontend intercepts it via `onToolCall`
   - The frontend automatically adds the tool output: "Email sent successfully"
   - The agent continues and generates the final response

3. **Check the database**:
   ```bash
   # Inspect the messages in the database
   sqlite3 mastra.db "SELECT id, role, content FROM messages ORDER BY created_at;"
   ```

4. **Observe the duplicate messages**:
   - One message with the original ID containing the tool call
   - Another message with ID suffixed with `__split-1` containing the final response
   - Both messages are returned when fetching the conversation history

5. **Refresh the page**:
   - The `GET /api/chat` endpoint returns both messages
   - This creates a confusing UI where the incomplete message is displayed

## Expected Behavior

Following the [Vercel AI SDK cookbook pattern](https://ai-sdk.dev/cookbook/next/human-in-the-loop#intercept-tool-call), the agent should:

1. Recognize that it's continuing an incomplete assistant message
2. Update the existing message with the tool result and final response
3. NOT create a new message with the `__split-1` suffix
4. Return only the complete, unified message when fetching history

## Workarounds Attempted

- ✗ Passing `originalMessages` to `createMessageStream` - no effect
- ✗ Using `generateId` and `generateMessageId` - ignored by Mastra
- ✗ Setting custom IDs in the message stream - overridden by Mastra

## Questions

1. Is there a way to tell Mastra to continue/update an existing incomplete message instead of creating a new one?
2. How can we prevent the `__split-1` suffix behavior when resuming message generation?
3. Should Mastra respect the AI SDK v5's `originalMessages` parameter for this use case?
4. Is there an alternative pattern for implementing human-in-the-loop tool confirmation with Mastra agents?

## Environment

- Mastra: `latest`
- AI SDK: `latest`
- Next.js: `16.0.10`
- React: `19.2.3`
- Node.js: `18+`

