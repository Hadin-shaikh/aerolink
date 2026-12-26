import { indiaEngine, INDIA_CARRIERS } from "../india_flight_engine.js";

const CARRIER_CODE = "SB";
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
          flight_id: { type: "string", description: "Optional flight ID such as SB204 or SB218." },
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
      description: `Read ${CARRIER.name} alternate rebooking, wallet-credit, and fare options for a flight_id.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as SB204." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "SB204").trim().toUpperCase();
        const rec = indiaEngine.getRecoveryOptions("AL101");
        return {
          ok: true,
          ...metaOf(),
          flight_id: id,
          policy: CARRIER.policySummary,
          refund_rule: CARRIER.refundRule,
          options: rec.options.filter((o) => o.flightNo.startsWith("SB")),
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
          flight_id: { type: "string", description: "Flight ID such as SB204." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "SB204").trim().toUpperCase();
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
          flight_id: { type: "string", description: "Flight ID such as SB204." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "SB204").trim().toUpperCase();
        const f = indiaEngine.getFlightByNumber(id);
        return {
          ok: true,
          ...metaOf(f || {}),
          flight_id: id,
          baggageKg: f?.baggageKg ?? CARRIER.baggageKg,
          cabinKg: f?.cabinKg ?? CARRIER.cabinKg,
          belt: f?.belt ?? "Belt 3",
          interline_transfer: true,
          cargo_supported: true,
          cargo_note: "Express domestic cargo available on trunk corridors.",
        };
      },
    });
  }
}

export const registerActions = BridgeActions.registerActions;
