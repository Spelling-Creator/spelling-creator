// An McpAgent whose props always belong to the request being served.
//
// McpAgent only reads props when its object starts, but one MCP connection
// outlives many access tokens. An object that stays awake would keep using the
// first token's props after that token expired, and every tool call would fail
// until the object happened to be evicted.
//
// McpAgent.serve looks the object up by name for every request, and that lookup
// calls `__unsafe_ensureInitialized` with the request's props. An object that is
// already running ignores them, so they are picked up here first.
//
// The SDK marks that method internal, and it has moved before: up to agents 0.20
// the same call was `setName`. An override of a method nothing calls any more
// fails silently, so freshPropsAgent.test.js goes through the real `serve`
// handler and fails if an update moves it again.

import { McpAgent } from "agents/mcp";

export class FreshPropsMcpAgent extends McpAgent {
  /** Whether a request's props differ from the ones already held. */
  propsChanged(next, current) {
    return next !== current;
  }

  async __unsafe_ensureInitialized(props) {
    if (props && this.propsChanged(props, this.props)) {
      await this.updateProps(props);
    }
    return super.__unsafe_ensureInitialized(props);
  }
}
