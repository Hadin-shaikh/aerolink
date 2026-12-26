import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_gate",
      description: "Read airport gate and airline gate copy (and timestamps/sources) for a flight_id such as AL108, or all gates if omitted.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as AL108." }
        }
      },
      execute: (args) => App.page.getGate(args?.flight_id || "")
    });

    actions.register({
      name: "get_weather",
      description: "Read synthetic weather report for an airport code (e.g. BOM, DEL), or all airports. Honours weather_online=false.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          airport: { type: "string", description: "Optional 3-letter airport code such as BOM or DEL." }
        }
      },
      execute: (args) => App.page.getWeather(args?.airport || "")
    });

    actions.register({
      name: "get_assistance",
      description: "Read terminal assistance status (e.g. wheelchair) for an airport code and illustrative diversion info.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          airport: { type: "string", description: "3-letter airport code such as BOM." }
        }
      },
      execute: (args) => App.page.getAssistance(args?.airport || "BOM")
    });
  }
}

export const registerActions = SiteActions.registerActions;
