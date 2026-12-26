import { indiaEngine, INDIA_CARRIERS } from "../india_flight_engine.js";

const CARRIER_CODE = "MR";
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
      description: `Read ${CARRIER.name} regional India domestic flight status, route, IST/UTC schedule, seats, and demo fare for a flight_id, or all ${CARRIER_CODE} flights if omitted.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Optional flight ID such as MR312 or MR501." },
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
      description: `Read ${CARRIER.name} regional feeder rebooking, self-transfer, and >6h meal/hotel coordination notes.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as MR312." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "MR312").trim().toUpperCase();
        const flights = indiaEngine.getFlights({ carrier: CARRIER_CODE }).slice(0, 4);
        return {
          ok: true,
          ...metaOf(),
          flight_id: id,
          policy: CARRIER.policySummary,
          refund_rule: CARRIER.refundRule,
          self_transfer_required: true,
          options: flights,
        };
      },
    });

    actions.register({
      name: "get_connection",
      description: `Read ${CARRIER.name} regional India connections, self-transfer warning, and MCT for a flight_id.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as MR312." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "MR312").trim().toUpperCase();
        const f = indiaEngine.getFlightByNumber(id);
        const hub = f?.destination || "AMD";
        const downstream = indiaEngine.getFlights({ carrier: CARRIER_CODE, origin: hub }).slice(0, 4);
        return {
          ok: true,
          ...metaOf(f || {}),
          flight_id: id,
          mctMin: CARRIER.mctMin,
          self_transfer: true,
          hub,
          connections: downstream,
        };
      },
    });

    actions.register({
      name: "get_baggage",
      description: `Read ${CARRIER.name} regional checked baggage allowance (15 kg / 12 kg) and explicit cargo unavailability.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          flight_id: { type: "string", description: "Flight ID such as MR312." },
        },
      },
      execute: async (args) => {
        const id = String(args?.flight_id || "MR312").trim().toUpperCase();
        const f = indiaEngine.getFlightByNumber(id);
        return {
          ok: true,
          ...metaOf(f || {}),
          flight_id: id,
          baggageKg: f?.baggageKg ?? 12,
          cabinKg: f?.cabinKg ?? 7,
          belt: f?.belt ?? "Belt 1",
          interline_transfer: false,
          cargo_supported: false,
          cargo_note: "Commercial cargo is unavailable on Meridian Regional ATR-72/Q400 regional aircraft.",
        };
      },
    });
  }
}

export const registerActions = BridgeActions.registerActions;
