import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "list_networks",
      description: "Live-fetch each registered AeroLink site's agent-manifest.json and return name, network, capabilities, URL, last_checked, and reachable status.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => App.page.listNetworks()
    });
  }
}

export const registerActions = SiteActions.registerActions;
