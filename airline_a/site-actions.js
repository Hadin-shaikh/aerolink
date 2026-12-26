import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_flight",
      description: "Read AirA (AeroVayu) flight status, route, departure/arrival times, seats, and fare for a flight_id (e.g. AL101, AL108, AL220), or all flights if omitted.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as AL101 or AL108." }
        }
      },
      execute: (args) => App.page.getFlight(args?.flight_id || "")
    });

    actions.register({
      name: "get_options",
      description: "Read AirA rebooking, refund, and travel credit options for a flight_id (e.g. AL101).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as AL101." }
        }
      },
      execute: (args) => App.page.getOptions(args?.flight_id || "AL101")
    });

    actions.register({
      name: "get_connection",
      description: "Read AirA downstream connection details and minimum transfer minutes (MCT) for a flight_id (e.g. AL101).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as AL101." }
        }
      },
      execute: (args) => App.page.getConnection(args?.flight_id || "AL101")
    });

    actions.register({
      name: "get_baggage",
      description: "Read AirA checked baggage status and service desk contact for a flight_id (e.g. AL101).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as AL101." }
        }
      },
      execute: (args) => App.page.getBaggage(args?.flight_id || "AL101")
    });
  }
}

export const registerActions = SiteActions.registerActions;
