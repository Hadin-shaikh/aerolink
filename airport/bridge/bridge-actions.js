import { indiaEngine } from "../india_flight_engine.js";

function metaOf(record = {}) {
  return {
    synthetic: true,
    source: record.source || "airport_desk",
    updated_at: record.updated_at || new Date().toISOString(),
    verification_status: record.verification_status || "Provider-reported",
    data_label: "Synthetic India Domestic Data",
  };
}

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_gate",
      description: "Read live BOM airport gate conflict (Gate 12 airline copy vs Gate 18 airport ops) for a flight_id such as AL108.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as AL108." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "AL108").trim().toUpperCase();
        const conflicts = indiaEngine.getGateConflicts("BOM");
        const flight = indiaEngine.getFlightByNumber(id);
        const match = conflicts.find((c) => c.flightNo === id) || conflicts[0];
        return {
          ok: true,
          ...metaOf(match || {}),
          flight_id: id,
          flight,
          conflict: match,
          conflicts,
        };
      },
    });

    actions.register({
      name: "get_weather",
      description: "Read live synthetic India airport weather report (wind kt, visibility m, rain mm/hr, METAR). Returns offline notice if toggled offline.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          airport: { type: "string", description: "3-letter India IATA code such as BOM, DEL, or JAI." },
        },
      },
      execute: async (args) => {
        const code = String(args?.airport || "BOM").trim().toUpperCase();
        const wx = indiaEngine.getWeather(code);
        return {
          ok: wx.online,
          weather_online: wx.online,
          ...metaOf(wx),
          weather: wx,
        };
      },
    });

    actions.register({
      name: "get_assistance",
      description: "Read BOM wheelchair/PRM assistance status and hypothetical BOM -> DEL / JAI monsoon diversion details.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          airport: { type: "string", description: "3-letter India IATA code such as BOM." },
        },
      },
      execute: async (args) => {
        const code = String(args?.airport || "BOM").trim().toUpperCase();
        return {
          ok: true,
          ...metaOf(),
          airport: code,
          assistance: {
            wheelchair_codes: ["WCHR", "WCHS", "WCHC"],
            escort_counter: "Terminal 2 PRM Desk (Near Gate 12/18)",
            privacy_categories: ["Flight information", "Passenger name", "Accessibility preference", "Contact information"],
            synthetic: true,
          },
          diversion: {
            status: "Hypothetical",
            verification_status: "Hypothetical",
            primary_route: "BOM -> DEL",
            alternate_airport: "JAI (Jaipur)",
            reason: "Simulated monsoon crosswind > 20 kt at BOM; JAI standby for DEL-bound arrivals.",
            ground_transport: "Express coach & rail transfer corridor (JAI -> DEL ~4.5h demo estimate).",
            synthetic: true,
          },
        };
      },
    });
  }
}

export const registerActions = BridgeActions.registerActions;
