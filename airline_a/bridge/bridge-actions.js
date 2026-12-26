import { indiaEngine, INDIA_CARRIERS } from "../india_flight_engine.js";

const CARRIER_CODE = "AL";
const CARRIER = INDIA_CARRIERS[CARRIER_CODE];

function metaOf(record = {}) {
  return {
    synthetic: true,
    source: record.source || CARRIER.key,
    updated_at: record.updated_at || new Date().toISOString(),
    verification_status: record.verification_status || "Provider-reported",
    data_label: "Synthetic India Domestic Data",
  };
}

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_flight",
      description: `Read ${CARRIER.name} India domestic flight status, route, IST/UTC schedule, seats, and demo fare for a flight_id, or all ${CARRIER_CODE} flights if omitted.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as AL101 or AL108." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "").trim().toUpperCase();
        if (!id) {
          const flights = indiaEngine.getFlights({ carrier: CARRIER_CODE });
          return { ok: true, ...metaOf(), flights };
        }
        const f = indiaEngine.getFlightByNumber(id);
        return f && f.carrier === CARRIER_CODE
          ? { ok: true, ...metaOf(f), flight: f }
          : { ok: false, reason: `Flight ${id} not found on ${CARRIER.name}.`, ...metaOf() };
      },
    });

    actions.register({
      name: "get_options",
      description: `Read ${CARRIER.name} rebooking, refund, and policy options for a flight_id.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as AL101." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "AL101").trim().toUpperCase();
        const rec = indiaEngine.getRecoveryOptions(id);
        return {
          ok: true,
          ...metaOf(),
          flight_id: id,
          policy: CARRIER.policySummary,
          refund_rule: CARRIER.refundRule,
          options: rec.options,
        };
      },
    });

    actions.register({
      name: "get_connection",
      description: `Read ${CARRIER.name} downstream India domestic connections and MCT for a flight_id.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as AL101." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "AL101").trim().toUpperCase();
        const f = indiaEngine.getFlightByNumber(id);
        const hub = f?.destination || "DEL";
        const downstream = indiaEngine.getFlights({ carrier: CARRIER_CODE, origin: hub }).slice(0, 4);
        return {
          ok: true,
          ...metaOf(f || {}),
          flight_id: id,
          mctMin: CARRIER.mctMin,
          hub,
          connections: downstream,
        };
      },
    });

    actions.register({
      name: "get_baggage",
      description: `Read ${CARRIER.name} checked baggage allowance, belt, and cargo support for a flight_id.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as AL101." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "AL101").trim().toUpperCase();
        const f = indiaEngine.getFlightByNumber(id);
        return {
          ok: true,
          ...metaOf(f || {}),
          flight_id: id,
          baggageKg: f?.baggageKg ?? CARRIER.baggageKg,
          cabinKg: f?.cabinKg ?? CARRIER.cabinKg,
          belt: f?.belt ?? "Belt 2",
          interline_transfer: true,
          cargo_supported: true,
          cargo_note: "Standard domestic belly cargo available on A320-class trunk routes.",
        };
      },
    });
  }
}

export const registerActions = BridgeActions.registerActions;
