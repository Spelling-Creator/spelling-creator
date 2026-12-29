// The props a tool sees have to be those of the request that called it. This
// goes through McpAgent.serve and a real Durable Object, because what it guards
// is the SDK's own path from one to the other (see freshPropsAgent.js).

import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { PropsProbe } from "./freshPropsAgent.test-agent.js";

const handler = PropsProbe.serve("/mcp", { binding: "PROPS_PROBE" });

async function send(message, { token, session }) {
  const response = await handler.fetch(
    new Request("https://hub.test/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...(session && { "Mcp-Session-Id": session }),
      },
      body: JSON.stringify({ jsonrpc: "2.0", ...message }),
    }),
    env,
    { props: { token }, waitUntil() {}, passThroughOnException() {} },
  );
  const body = await response.text();
  const data = body.split("\n").find((line) => line.startsWith("data: "));
  return {
    status: response.status,
    session: response.headers.get("mcp-session-id"),
    result: data && JSON.parse(data.slice("data: ".length)).result,
  };
}

const callTool = async (options) => {
  const { result } = await send(
    { id: 2, method: "tools/call", params: { name: "token", arguments: {} } },
    options,
  );
  return result.content[0].text;
};

describe("FreshPropsMcpAgent", () => {
  it("gives a running connection the props of each new access token", async () => {
    const { status, session } = await send(
      {
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "test", version: "0" },
        },
      },
      { token: "first" },
    );
    expect(status).toBe(200);
    await send(
      { method: "notifications/initialized" },
      { token: "first", session },
    );

    expect(await callTool({ token: "first", session })).toBe("first/1");
    // Still the same start, so the new token reached an object already running.
    expect(await callTool({ token: "second", session })).toBe("second/1");
  });
});
