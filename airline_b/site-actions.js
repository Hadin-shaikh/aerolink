import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_flight",
      description: "Read AirB (SkyBridge Air) flight status, route, schedule, seats, and fare for a flight_id (e.g. SB204, SB212, SB305, SB410), or all flights if omitted.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as SB204." }
        }
      },
      execute: (args) => App.page.getFlight(args?.flight_id || "")
    });

    actions.register({
      name: "get_options",
      description: "Read AirB rebooking, refund, and 18-month SkyBridge Wallet credit policies for a flight_id (e.g. SB204).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as SB204." }
        }
      },
      execute: (args) => App.page.getOptions(args?.flight_id || "SB204")
    });

    actions.register({
      name: "get_connection",
      description: "Read AirB inter-terminal connection details and MCT for a flight_id (e.g. SB204).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as SB204." }
        }
      },
      execute: (args) => App.page.getConnection(args?.flight_id || "SB204")
    });

    actions.register({
      name: "get_baggage",
      description: "Read AirB baggage allowance and desk contact for a flight_id (e.g. SB204).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as SB204." }
        }
      },
      execute: (args) => App.page.getBaggage(args?.flight_id || "SB204")
    });
  }
}

export const registerActions = SiteActions.registerActions;
