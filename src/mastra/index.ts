import { Mastra } from "@mastra/core";
import { PinoLogger } from "@mastra/loggers";

import { emailAgent } from "./agents/email-agent";
import { LibSQLStore } from "@mastra/libsql";

export const mastra = new Mastra({
  storage: new LibSQLStore({
    url: `file:./mastra.db`,
  }),
  agents: { emailAgent },
  logger: new PinoLogger({
    name: "Mastra",
    level: "info",
  }),
});
