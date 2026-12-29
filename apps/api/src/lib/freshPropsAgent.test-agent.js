// Test-only agent for freshPropsAgent.test.js: one tool that says which token
// the connection is holding, and how many times the object has started.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { FreshPropsMcpAgent } from "./freshPropsAgent.js";

export class PropsProbe extends FreshPropsMcpAgent {
  starts = 0;

  async init() {
    this.starts += 1;
    this.server = new McpServer({ name: "props-probe", version: "0.0.0" });
    this.server.registerTool(
      "token",
      { description: "The token held" },
      () => ({
        content: [{ type: "text", text: `${this.props.token}/${this.starts}` }],
      }),
    );
  }
}
