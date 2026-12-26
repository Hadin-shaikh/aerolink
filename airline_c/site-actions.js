import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_flight",
      description: "Read AirC (Meridian Regional) flight status, self-transfer indicator, schedule, and verification_status for a flight_id (e.g. MR501, MR518, MR602, MR999), or all flights if omitted.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as MR501 or MR999." }
        }
      },
      execute: (args) => App.page.getFlight(args?.flight_id || "")
    });

    actions.register({
      name: "get_options",
      description: "Read AirC rebooking, voucher, and hotel/meal coordination options for a flight_id (e.g. MR518).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as MR518." }
        }
      },
      execute: (args) => App.page.getOptions(args?.flight_id || "MR518")
    });

    actions.register({
      name: "get_connection",
      description: "Read AirC self-transfer connection indicator and late-night hotel/meal notes for a flight_id (e.g. MR501, MR999).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as MR501." }
        }
      },
      execute: (args) => App.page.getConnection(args?.flight_id || "MR501")
    });

    actions.register({
      name: "get_baggage",
      description: "Read AirC baggage rules and explicit cargo availability status (cargo_supported=false) for a flight_id (e.g. MR501).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as MR501." }
        }
      },
      execute: (args) => App.page.getBaggage(args?.flight_id || "MR501")
    });
  }
}

export const registerActions = SiteActions.registerActions;
