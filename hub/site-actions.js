import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_hub_info",
      description: "Read AeroLink Hub partner links, official desk notice, and Synthetic Demo Data label.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => App.page.getInfo()
    });
  }
}

export const registerActions = SiteActions.registerActions;
