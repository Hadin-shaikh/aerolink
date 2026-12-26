import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * AeroLink Live Synthetic Data Generator (6-Origin Edition)
 *
 * Generates fresh, realistic, time-varying synthetic aviation data for:
 *   - airline_a/data.json (AirA / AeroVayu)
 *   - airline_b/data.json (AirB / SkyBridge Air)
 *   - airline_c/data.json (AirC / Meridian Regional)
 *   - airport/data.json   (Airport & Weather Desk)
 *   (plus dist/ copies if built)
 *
 * Every record includes provenance metadata:
 *   synthetic: true, source, updated_at (ISO), verification_status
 *
 * Usage:
 *   node scripts/generate_data.mjs                  # generate once
 *   node scripts/generate_data.mjs --watch 15       # regenerate every 15s
 *   node scripts/generate_data.mjs --weather-offline # simulate weather offline
 */

const args = process.argv.slice(2);
const watchIdx = args.indexOf('--watch');
const watchSeconds = watchIdx !== -1 ? Math.max(5, Number(args[watchIdx + 1]) || 15) : 0;
const weatherOffline = args.includes('--weather-offline');

const ROUTES = [
  { from: 'BOM', to: 'DEL', durationMin: 130 },
  { from: 'DEL', to: 'BLR', durationMin: 165 },
  { from: 'BOM', to: 'JAI', durationMin: 105 },
  { from: 'BLR', to: 'HYD', durationMin: 75 },
  { from: 'BOM', to: 'GOI', durationMin: 70 },
  { from: 'DEL', to: 'MAA', durationMin: 170 },
  { from: 'CCU', to: 'DEL', durationMin: 145 },
  { from: 'HYD', to: 'BOM', durationMin: 85 },
  { from: 'BOM', to: 'DXB', durationMin: 195 },
  { from: 'DEL', to: 'SIN', durationMin: 345 },
];

const WEATHER_CONDITIONS = [
  { condition: 'Clear', severity: 'Low' },
  { condition: 'Scattered clouds', severity: 'Low' },
  { condition: 'Light rain', severity: 'Low' },
  { condition: 'Gusty crosswinds', severity: 'Moderate' },
  { condition: 'Low visibility fog', severity: 'Moderate' },
  { condition: 'Heavy rain', severity: 'Moderate' },
];

const FLIGHT_STATUSES = ['On time', 'On time', 'On time', 'Boarding', 'Delayed 20m', 'Delayed 45m', 'Cancelled'];
const BAGGAGE_STATES = ['Checked in', 'Loaded on aircraft', 'In transfer', 'Delayed at origin', 'Unknown'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatTimestamp(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function addMinutesToHHMM(hhmm, mins) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + mins) % (24 * 60);
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeMeta(source, isoNow, verificationStatus = 'Provider-reported') {
  return {
    synthetic: true,
    source,
    updated_at: isoNow,
    verification_status: verificationStatus,
  };
}

function buildDynamicFlights({ prefix, carrierName, source, isoNow, now, usedIds, count, baggageDesk, baseFareInr }) {
  const flights = [];
  const options = {};
  const baggage = {};
  const gates = {};
  const currentHHMM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

  for (let i = 0; i < count; i++) {
    let num;
    do {
      num = randInt(300, 899);
    } while (usedIds.has(`${prefix}${num}`));
    const flightId = `${prefix}${num}`;
    usedIds.add(flightId);

    const route = ROUTES[i % ROUTES.length];
    const depHour = (now.getHours() + 1 + i) % 24;
    const depMin = pick([0, 15, 30, 45]);
    const departs = `${pad2(depHour)}:${pad2(depMin)}`;
    const arrives = addMinutesToHHMM(departs, route.durationMin);
    const flightStatus = pick(FLIGHT_STATUSES);

    const flightObj = {
      ...makeMeta(source, isoNow, flightStatus === 'Cancelled' ? 'Confirmed' : 'Provider-reported'),
      flight_id: flightId,
      carrier: carrierName,
      from: route.from,
      to: route.to,
      departs,
      arrives,
      flight_status: flightStatus,
      fare_inr: baseFareInr + randInt(-400, 1800),
      self_transfer: false,
    };
    if (flightStatus !== 'Cancelled') {
      flightObj.seats = randInt(2, 42);
    }
    flights.push(flightObj);

    if (flightStatus === 'Cancelled' || flightStatus.startsWith('Delayed')) {
      options[flightId] = [
        { ...makeMeta(source, isoNow, 'Provider-reported'), option: 'Rebook', conditions: `Next available ${carrierName} flight; fare difference may apply` },
        { ...makeMeta(source, isoNow, 'Provider-reported'), option: 'Refund', conditions: 'Airline review required' },
        { ...makeMeta(source, isoNow, 'Provider-reported'), option: 'Credit', conditions: 'Valid 12 months, airline approval required' },
      ];
    }

    baggage[flightId] = {
      ...makeMeta(source, isoNow, 'Provider-reported'),
      baggage_status: pick(BAGGAGE_STATES),
      support_channel: baggageDesk,
    };

    const gateNum = String(randInt(1, 32));
    gates[flightId] = {
      ...makeMeta('airport_desk', isoNow, 'Provider-reported'),
      airport_gate: { gate: gateNum, updated: currentHHMM },
      airline_gate_copy: { gate: gateNum, updated: currentHHMM, source },
    };
  }

  return { flights, options, baggage, gates };
}

export function generateDatasets({ now = new Date(), weatherOnline = !weatherOffline } = {}) {
  const timestamp = formatTimestamp(now);
  const isoNow = now.toISOString();
  const staleIso = new Date(now.getTime() - 18 * 3600 * 1000).toISOString();
  const currentHHMM = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

  // =========================================================================
  // 1. AirA (AeroVayu) — Flagship carrier (port 8081)
  // =========================================================================
  const airASource = 'air_a_desk';
  const airAFlights = [
    {
      ...makeMeta(airASource, isoNow, 'Confirmed'),
      flight_id: 'AL101',
      carrier: 'AirA (AeroVayu)',
      from: 'BOM',
      to: 'DEL',
      departs: '08:30',
      arrives: '10:45',
      flight_status: 'Cancelled',
      fare_inr: 6450,
      self_transfer: false,
      notes: 'Cancelled due to operational rotation; passengers eligible for rebook, refund, or credit review.',
    },
    {
      ...makeMeta(airASource, isoNow, 'Confirmed'),
      flight_id: 'AL108',
      carrier: 'AirA (AeroVayu)',
      from: 'BOM',
      to: 'DEL',
      departs: '13:00',
      arrives: '15:10',
      flight_status: 'On time',
      seats: 12,
      fare_inr: 7250,
      self_transfer: false,
      notes: 'Primary same-day rebooking option for AL101.',
    },
    {
      ...makeMeta(airASource, isoNow, 'Confirmed'),
      flight_id: 'AL220',
      carrier: 'AirA (AeroVayu)',
      from: 'DEL',
      to: 'IXC',
      departs: '12:30',
      arrives: '13:30',
      flight_status: 'On time',
      seats: 18,
      fare_inr: 4100,
      self_transfer: false,
      notes: 'Downstream DEL->IXC leg; AL108 arrives at 15:10 so AL220 cannot be caught on original schedule.',
    },
  ];

  const airAOptions = {
    AL101: [
      { ...makeMeta(airASource, isoNow, 'Provider-reported'), option: 'Rebook', conditions: 'AL108 (13:00 BOM->DEL); INR 800 fare difference may apply; 12 seats open' },
      { ...makeMeta(airASource, isoNow, 'Provider-reported'), option: 'Refund', conditions: 'Full base-fare refund to original payment method; airline review required (5-7 business days)' },
      { ...makeMeta(airASource, isoNow, 'Provider-reported'), option: 'Credit', conditions: 'Travel credit valid 12 months on AirA; airline approval required' },
    ],
  };

  const airAConnections = {
    AL101: {
      ...makeMeta(airASource, isoNow, 'Confirmed'),
      next: 'AL220',
      min_transfer_minutes: 60,
      self_transfer: false,
      protected_connection: true,
      note: 'Protected single-ticket connection at DEL T3; rebooking onto AL108 (arriving 15:10) misconnects with 12:30 AL220.',
    },
  };

  const airABaggage = {
    AL101: {
      ...makeMeta(airASource, isoNow, 'Unverified'),
      baggage_status: 'Unknown',
      support_channel: 'AIR_A service desk (BOM Terminal 2 Counter B14)',
    },
    AL108: {
      ...makeMeta(airASource, isoNow, 'Provider-reported'),
      baggage_status: 'Transfer pending rebook confirmation',
      support_channel: 'AIR_A service desk (BOM Terminal 2 Counter B14)',
    },
  };

  const airADyn = buildDynamicFlights({
    prefix: 'AL',
    carrierName: 'AirA (AeroVayu)',
    source: airASource,
    isoNow,
    now,
    usedIds: new Set(['AL101', 'AL108', 'AL220']),
    count: 5,
    baggageDesk: 'AIR_A service desk',
    baseFareInr: 6200,
  });

  const airlineAData = {
    ...makeMeta(airASource, isoNow, 'Provider-reported'),
    airline_code: 'AL',
    airline_name: 'AirA (AeroVayu)',
    data_label: 'Synthetic Demo Data',
    last_updated: timestamp,
    status: 'Provider-reported',
    cargo_supported: true,
    cargo_note: 'Priority belly cargo available on widebody BOM-DEL rotations; inquire at AirA Cargo.',
    flights: [...airAFlights, ...airADyn.flights],
    options: { ...airAOptions, ...airADyn.options },
    connections: airAConnections,
    baggage: { ...airABaggage, ...airADyn.baggage },
  };

  // =========================================================================
  // 2. AirB (SkyBridge Air) — Competing carrier (port 8084)
  // =========================================================================
  const airBSource = 'air_b_desk';
  const airBFlights = [
    {
      ...makeMeta(airBSource, isoNow, 'Confirmed'),
      flight_id: 'SB204',
      carrier: 'AirB (SkyBridge Air)',
      from: 'BOM',
      to: 'DEL',
      departs: '11:45',
      arrives: '14:00',
      flight_status: 'On time',
      seats: 7,
      fare_inr: 6900,
      self_transfer: false,
      notes: 'Earlier competing BOM->DEL departure with zero-fee Flexi re-accommodation.',
    },
    {
      ...makeMeta(airBSource, isoNow, 'Confirmed'),
      flight_id: 'SB212',
      carrier: 'AirB (SkyBridge Air)',
      from: 'BOM',
      to: 'DEL',
      departs: '15:20',
      arrives: '17:35',
      flight_status: 'On time',
      seats: 19,
      fare_inr: 5950,
      self_transfer: false,
      notes: 'Lower-fare afternoon BOM->DEL option.',
    },
    {
      ...makeMeta(airBSource, isoNow, 'Provider-reported'),
      flight_id: 'SB305',
      carrier: 'AirB (SkyBridge Air)',
      from: 'BOM',
      to: 'JAI',
      departs: '13:40',
      arrives: '15:25',
      flight_status: 'On time',
      seats: 9,
      fare_inr: 5400,
      self_transfer: false,
      notes: 'Direct BOM->JAI service useful if DEL is congested.',
    },
    {
      ...makeMeta(airBSource, isoNow, 'Provider-reported'),
      flight_id: 'SB410',
      carrier: 'AirB (SkyBridge Air)',
      from: 'DEL',
      to: 'BLR',
      departs: '16:15',
      arrives: '19:00',
      flight_status: 'On time',
      seats: 14,
      fare_inr: 7600,
      self_transfer: false,
      notes: 'Afternoon DEL->BLR trunk flight.',
    },
  ];

  const airBOptions = {
    SB204: [
      { ...makeMeta(airBSource, isoNow, 'Provider-reported'), option: 'Rebook', conditions: 'Zero change fee on SkyBridge Flex; INR 450 fare gap vs AL101' },
      { ...makeMeta(airBSource, isoNow, 'Provider-reported'), option: 'Refund', conditions: 'Instant wallet refund or 3-day card settlement (INR 500 admin fee on Saver)' },
      { ...makeMeta(airBSource, isoNow, 'Provider-reported'), option: 'Credit', conditions: 'SkyBridge Wallet credit valid 18 months; transferable within family' },
    ],
    SB212: [
      { ...makeMeta(airBSource, isoNow, 'Provider-reported'), option: 'Rebook', conditions: '19 seats open; lower fare than AL108 (INR 5,950)' },
      { ...makeMeta(airBSource, isoNow, 'Provider-reported'), option: 'Credit', conditions: 'Valid 18 months; transferable' },
    ],
    SB305: [
      { ...makeMeta(airBSource, isoNow, 'Provider-reported'), option: 'Rebook', conditions: 'Direct BOM->JAI alternate; 9 seats open' },
    ],
  };

  const airBConnections = {
    SB204: {
      ...makeMeta(airBSource, isoNow, 'Provider-reported'),
      next: 'SB410',
      min_transfer_minutes: 75,
      self_transfer: false,
      protected_connection: true,
      note: 'DEL T2->T3 inter-terminal transfer requires 75m minimum.',
    },
  };

  const airBBaggage = {
    SB204: {
      ...makeMeta(airBSource, isoNow, 'Provider-reported'),
      baggage_status: '20kg checked + 7kg cabin included',
      support_channel: 'SkyBridge Baggage Counter (BOM T2 Row D)',
    },
    SB305: {
      ...makeMeta(airBSource, isoNow, 'Provider-reported'),
      baggage_status: '15kg checked + 7kg cabin included',
      support_channel: 'SkyBridge Baggage Counter (BOM T2 Row D)',
    },
  };

  const airBDyn = buildDynamicFlights({
    prefix: 'SB',
    carrierName: 'AirB (SkyBridge Air)',
    source: airBSource,
    isoNow,
    now,
    usedIds: new Set(['SB204', 'SB212', 'SB305', 'SB410']),
    count: 4,
    baggageDesk: 'SkyBridge Baggage Counter',
    baseFareInr: 5800,
  });

  const airlineBData = {
    ...makeMeta(airBSource, isoNow, 'Provider-reported'),
    airline_code: 'SB',
    airline_name: 'AirB (SkyBridge Air)',
    data_label: 'Synthetic Demo Data',
    last_updated: timestamp,
    status: 'Provider-reported',
    cargo_supported: false,
    cargo_note: 'Passenger baggage only; freight cargo is not offered on SkyBridge Air.',
    flights: [...airBFlights, ...airBDyn.flights],
    options: { ...airBOptions, ...airBDyn.options },
    connections: airBConnections,
    baggage: { ...airBBaggage, ...airBDyn.baggage },
  };

  // =========================================================================
  // 3. AirC (Meridian Regional) — Secondary & regional/intl (port 8085)
  // =========================================================================
  const airCSource = 'air_c_desk';
  const airCFlights = [
    {
      ...makeMeta(airCSource, isoNow, 'Provider-reported'),
      flight_id: 'MR501',
      carrier: 'AirC (Meridian Regional)',
      from: 'BOM',
      to: 'JAI',
      departs: '14:20',
      arrives: '16:10',
      flight_status: 'On time',
      seats: 11,
      fare_inr: 5150,
      self_transfer: true,
      notes: 'Regional turboprop/jet; separate-ticket self-transfer at JAI.',
    },
    {
      ...makeMeta(airCSource, isoNow, 'Provider-reported'),
      flight_id: 'MR518',
      carrier: 'AirC (Meridian Regional)',
      from: 'DEL',
      to: 'IXC',
      departs: '22:15',
      arrives: '23:20',
      flight_status: 'Delayed 30m',
      seats: 6,
      fare_inr: 4450,
      self_transfer: true,
      notes: 'Late-night regional leg; hotel/meal voucher desk closes 23:30 at IXC.',
    },
    {
      ...makeMeta(airCSource, isoNow, 'Provider-reported'),
      flight_id: 'MR602',
      carrier: 'AirC (Meridian Regional)',
      from: 'BOM',
      to: 'DXB',
      departs: '19:45',
      arrives: '21:55',
      flight_status: 'On time',
      seats: 15,
      fare_inr: 16800,
      self_transfer: false,
      notes: 'Evening regional-international connection; passport/visa check required at BOM.',
    },
    {
      ...makeMeta(airCSource, staleIso, 'Unverified'),
      flight_id: 'MR999',
      carrier: 'AirC (Meridian Regional)',
      from: 'DEL',
      to: 'JAI',
      departs: '23:10',
      arrives: '00:15',
      flight_status: 'Scheduled (Stale feed)',
      seats: 4,
      fare_inr: 3900,
      self_transfer: true,
      notes: 'Stale-update test record: feed last refreshed >18h ago; verify before relying on schedule.',
    },
  ];

  const airCOptions = {
    MR518: [
      { ...makeMeta(airCSource, isoNow, 'Provider-reported'), option: 'Rebook', conditions: 'Self-transfer warning: baggage must be collected and re-checked at DEL; hotel/meal coordination available if delay > 120m' },
      { ...makeMeta(airCSource, isoNow, 'Provider-reported'), option: 'Refund', conditions: 'Voucher preferred; cash refund only for >180m delay' },
      { ...makeMeta(airCSource, isoNow, 'Provider-reported'), option: 'Credit', conditions: 'Valid 6 months on Meridian Regional routes only' },
    ],
    MR501: [
      { ...makeMeta(airCSource, isoNow, 'Provider-reported'), option: 'Rebook', conditions: 'Point-to-point regional fare; INR 650 change fee' },
    ],
  };

  const airCConnections = {
    MR501: {
      ...makeMeta(airCSource, isoNow, 'Provider-reported'),
      next: 'MR518',
      min_transfer_minutes: 95,
      self_transfer: true,
      protected_connection: false,
      hotel_meal_notes: 'Late-night arrival after 22:00: partner hotel shuttle (AeroInn IXC) & meal voucher desk available on confirmed >2h delay.',
    },
    MR999: {
      ...makeMeta(airCSource, staleIso, 'Unverified'),
      next: 'None',
      min_transfer_minutes: 90,
      self_transfer: true,
      protected_connection: false,
      hotel_meal_notes: 'Stale schedule record (>18h old) — confirm with Meridian Regional gate desk.',
    },
  };

  const airCBaggage = {
    MR501: {
      ...makeMeta(airCSource, isoNow, 'Provider-reported'),
      baggage_status: 'Self-transfer: collect & re-check required',
      support_channel: 'Meridian Regional Desk (Terminal 1C)',
      cargo_supported: false,
      cargo_message: 'Cargo capability is explicitly unavailable on AirC (Meridian Regional) passenger flights.',
    },
    MR518: {
      ...makeMeta(airCSource, isoNow, 'Provider-reported'),
      baggage_status: '15kg checked; late-night collection at Belt 2',
      support_channel: 'Meridian Regional Desk (DEL T1)',
      cargo_supported: false,
      cargo_message: 'Cargo capability is explicitly unavailable on AirC (Meridian Regional) passenger flights.',
    },
  };

  const airCDyn = buildDynamicFlights({
    prefix: 'MR',
    carrierName: 'AirC (Meridian Regional)',
    source: airCSource,
    isoNow,
    now,
    usedIds: new Set(['MR501', 'MR518', 'MR602', 'MR999']),
    count: 3,
    baggageDesk: 'Meridian Regional Desk',
    baseFareInr: 4800,
  });

  const airlineCData = {
    ...makeMeta(airCSource, isoNow, 'Provider-reported'),
    airline_code: 'MR',
    airline_name: 'AirC (Meridian Regional)',
    data_label: 'Synthetic Demo Data',
    last_updated: timestamp,
    status: 'Provider-reported',
    cargo_supported: false,
    cargo_note: 'Cargo capability unavailable: Meridian Regional operates passenger-only regional service.',
    flights: [...airCFlights, ...airCDyn.flights],
    options: { ...airCOptions, ...airCDyn.options },
    connections: airCConnections,
    baggage: { ...airCBaggage, ...airCDyn.baggage },
  };

  // =========================================================================
  // 4. Airport & Weather Desk (port 8082)
  // =========================================================================
  const airportSource = 'airport_desk';
  const gates = {
    AL108: {
      ...makeMeta(airportSource, isoNow, 'Unverified'),
      airport_gate: { gate: '18', updated: '14:08', source: 'airport_desk' },
      airline_gate_copy: { gate: '12', updated: '14:05', source: 'air_a_desk' },
      conflict_detected: true,
      note: 'Gate conflict detected: Airport shows Gate 18 (14:08), AirA shows Gate 12 (14:05). Verify on terminal FIDS before boarding.',
    },
    SB204: {
      ...makeMeta(airportSource, isoNow, 'Confirmed'),
      airport_gate: { gate: '22', updated: currentHHMM, source: 'airport_desk' },
      airline_gate_copy: { gate: '22', updated: currentHHMM, source: 'air_b_desk' },
      conflict_detected: false,
    },
    MR501: {
      ...makeMeta(airportSource, isoNow, 'Provider-reported'),
      airport_gate: { gate: '04', updated: currentHHMM, source: 'airport_desk' },
      airline_gate_copy: { gate: '04', updated: currentHHMM, source: 'air_c_desk' },
      conflict_detected: false,
    },
    ...airADyn.gates,
    ...airBDyn.gates,
  };

  const weather = [
    { ...makeMeta('WX_agent_01', isoNow, 'Provider-reported'), airport: 'BOM', condition: 'Heavy rain', severity: 'Moderate', linked_flight: null },
    ...(['DEL', 'BLR', 'HYD', 'JAI', 'IXC']).map((code) => {
      const wx = pick(WEATHER_CONDITIONS);
      return {
        ...makeMeta('WX_agent_01', isoNow, 'Provider-reported'),
        airport: code,
        condition: wx.condition,
        severity: wx.severity,
        linked_flight: null,
      };
    }),
  ];

  const airportData = {
    ...makeMeta(airportSource, isoNow, 'Provider-reported'),
    data_label: 'Synthetic Demo Data',
    last_updated: timestamp,
    status: 'Provider-reported',
    weather_online: weatherOnline,
    gates,
    weather,
    assistance: {
      BOM: {
        ...makeMeta(airportSource, isoNow, 'Provider-reported'),
        type: 'Wheelchair',
        listed: true,
        confirmed: false,
        channel: 'Terminal 2 PRM Help Desk',
        privacy_categories: ['mobility_aid', 'terminal_escort', 'medical_privacy_scope'],
        note: 'Passenger consent required before sharing mobility or medical categories with airport assistance desk.',
      },
      DEL: {
        ...makeMeta(airportSource, isoNow, 'Confirmed'),
        type: 'Wheelchair',
        listed: true,
        confirmed: true,
        channel: 'Terminal 3 PRM Desk',
        privacy_categories: ['mobility_aid', 'terminal_escort'],
      },
    },
    diversion: {
      ...makeMeta(airportSource, isoNow, 'Hypothetical'),
      origin: 'BOM',
      planned: 'DEL',
      alternate: 'JAI',
      status: 'Hypothetical',
      ground: 'Road (NH48 ~4.5h) or rail (Shatabdi Express ~4.5h) — needs live assessment; not a confirmed diversion.',
    },
  };

  return { airlineAData, airlineBData, airlineCData, airportData };
}

function writeTargets({ airlineAData, airlineBData, airlineCData, airportData }) {
  const targets = [
    ['airline_a/data.json', airlineAData],
    ['airline_b/data.json', airlineBData],
    ['airline_c/data.json', airlineCData],
    ['airport/data.json', airportData],
    ['dist/airline_a/data.json', airlineAData],
    ['dist/airline_b/data.json', airlineBData],
    ['dist/airline_c/data.json', airlineCData],
    ['dist/airport/data.json', airportData],
  ];
  const written = [];
  for (const [relPath, payload] of targets) {
    const dir = relPath.split('/')[0];
    if (relPath.startsWith('dist/') && !existsSync(join(dir, relPath.split('/')[1]))) continue;
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(relPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    written.push(relPath);
  }
  const totalFlights = airlineAData.flights.length + airlineBData.flights.length + airlineCData.flights.length;
  console.log(`[${airlineAData.last_updated}] Generated fresh data -> ${written.join(', ')} (${totalFlights} flights across 3 airlines, weather_online=${airportData.weather_online})`);
}

function runOnce() {
  writeTargets(generateDatasets());
}

runOnce();
if (watchSeconds > 0) {
  console.log(`Live data generator watching every ${watchSeconds}s. Press Ctrl+C to stop.`);
  setInterval(runOnce, watchSeconds * 1000);
}
