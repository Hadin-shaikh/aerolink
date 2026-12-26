import { probeDirectory } from "../script.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "list_networks",
      description: "Live-fetch registered AeroLink sites' agent-manifest.json and return reachability, capabilities, and URLs.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => probeDirectory()
    });
  }
}

export const registerActions = BridgeActions.registerActions;
