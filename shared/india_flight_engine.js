// Deterministic India-Only Domestic Flight Engine (Zero LLM Calls)
// Generates, updates, and persists synthetic India domestic flights, weather, gate conflicts, and PNRs.

export const INDIA_AIRPORTS = {
  DEL: { iata: 'DEL', city: 'Delhi', name: 'Indira Gandhi Intl (Domestic)', region: 'North', terminal: 'T3 / T1D', runway: 'RWY 28/10', xPct: 33.8, yPct: 33.1, climate: 'Haze / Gusts', lat: 28.556, lon: 77.100 },
  JAI: { iata: 'JAI', city: 'Jaipur', name: 'Jaipur Domestic', region: 'North', terminal: 'T2', runway: 'RWY 27/09', xPct: 29.5, yPct: 38.0, climate: 'Clear / Dry', lat: 26.824, lon: 75.812 },
  LKO: { iata: 'LKO', city: 'Lucknow', name: 'Chaudhary Charan Singh', region: 'North', terminal: 'T3', runway: 'RWY 27/09', xPct: 46.2, yPct: 38.2, climate: 'Calm / Light Mist', lat: 26.761, lon: 80.889 },
  IXC: { iata: 'IXC', city: 'Chandigarh', name: 'Shaheed Bhagat Singh', region: 'North', terminal: 'T1', runway: 'RWY 29/11', xPct: 33.1, yPct: 27.1, climate: 'Clear Foothills', lat: 30.673, lon: 76.788 },
  SXR: { iata: 'SXR', city: 'Srinagar', name: 'Sheikh ul-Alam', region: 'North', terminal: 'T1', runway: 'RWY 31/13', xPct: 27.5, yPct: 17.5, climate: 'Crisp Valley', lat: 33.987, lon: 74.774 },
  VNS: { iata: 'VNS', city: 'Varanasi', name: 'Lal Bahadur Shastri', region: 'North', terminal: 'T1', runway: 'RWY 27/09', xPct: 58.8, yPct: 41.3, climate: 'Warm / Calm', lat: 25.452, lon: 82.859 },
  ATQ: { iata: 'ATQ', city: 'Amritsar', name: 'Sri Guru Ram Dass Jee', region: 'North', terminal: 'T1', runway: 'RWY 34/16', xPct: 27.7, yPct: 21.3, climate: 'Light Breeze', lat: 31.709, lon: 74.797 },
  BOM: { iata: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj', region: 'West', terminal: 'T2 / T1', runway: 'RWY 27/09', xPct: 19.0, yPct: 60.0, climate: 'Monsoon Crosswind', lat: 19.089, lon: 72.868 },
  AMD: { iata: 'AMD', city: 'Ahmedabad', name: 'Sardar Vallabhbhai Patel', region: 'West', terminal: 'T1', runway: 'RWY 23/05', xPct: 18.6, yPct: 48.8, climate: 'Warm / Gusty', lat: 23.077, lon: 72.634 },
  PNQ: { iata: 'PNQ', city: 'Pune', name: 'Pune Lohegaon', region: 'West', terminal: 'T1', runway: 'RWY 28/10', xPct: 21.9, yPct: 61.8, climate: 'Overcast / Showers', lat: 18.582, lon: 73.919 },
  GOI: { iata: 'GOI', city: 'Goa Dabolim', name: 'Goa Dabolim', region: 'West', terminal: 'T1', runway: 'RWY 26/08', xPct: 28.5, yPct: 64.0, climate: 'Coastal Rain', lat: 15.380, lon: 73.831 },
  IDR: { iata: 'IDR', city: 'Indore', name: 'Devi Ahilya Bai Holkar', region: 'West', terminal: 'T1', runway: 'RWY 25/07', xPct: 34.1, yPct: 48.0, climate: 'Partly Cloudy', lat: 22.722, lon: 75.801 },
  NAG: { iata: 'NAG', city: 'Nagpur', name: 'Dr. Babasaheb Ambedkar', region: 'West', terminal: 'T1', runway: 'RWY 32/14', xPct: 39.4, yPct: 54.0, climate: 'Clear / Warm', lat: 21.092, lon: 79.047 },
  BLR: { iata: 'BLR', city: 'Bengaluru', name: 'Kempegowda', region: 'South', terminal: 'T1 / T2', runway: 'RWY 27R/09L', xPct: 34.1, yPct: 77.0, climate: 'Cool / Light Wind', lat: 13.199, lon: 77.706 },
  HYD: { iata: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi', region: 'South', terminal: 'T1', runway: 'RWY 27L/09R', xPct: 37.7, yPct: 64.6, climate: 'Scattered Clouds', lat: 17.240, lon: 78.429 },
  MAA: { iata: 'MAA', city: 'Chennai', name: 'Chennai Domestic', region: 'South', terminal: 'T1', runway: 'RWY 25/07', xPct: 43.6, yPct: 77.0, climate: 'Humid Sea Breeze', lat: 12.994, lon: 80.171 },
  COK: { iata: 'COK', city: 'Kochi', name: 'Cochin', region: 'South', terminal: 'T1', runway: 'RWY 27/09', xPct: 29.7, yPct: 85.4, climate: 'Tropical Showers', lat: 10.152, lon: 76.402 },
  TRV: { iata: 'TRV', city: 'Thiruvananthapuram', name: 'Trivandrum', region: 'South', terminal: 'T1', runway: 'RWY 32/14', xPct: 32.3, yPct: 89.2, climate: 'Coastal Breeze', lat: 8.482, lon: 76.920 },
  CCU: { iata: 'CCU', city: 'Kolkata', name: 'Netaji Subhas Chandra Bose', region: 'East', terminal: 'T2', runway: 'RWY 19L/01R', xPct: 69.9, yPct: 49.7, climate: 'Humid / Overcast', lat: 22.655, lon: 88.447 },
  PAT: { iata: 'PAT', city: 'Patna', name: 'Jay Prakash Narayan', region: 'East', terminal: 'T1', runway: 'RWY 25/07', xPct: 63.6, yPct: 46.8, climate: 'Light Haze', lat: 25.591, lon: 85.088 },
  BBI: { iata: 'BBI', city: 'Bhubaneswar', name: 'Biju Patnaik', region: 'East', terminal: 'T1', runway: 'RWY 32/14', xPct: 60.1, yPct: 47.9, climate: 'Coastal Clouds', lat: 20.244, lon: 85.818 },
  GAU: { iata: 'GAU', city: 'Guwahati', name: 'Lokpriya Gopinath Bordoloi', region: 'Northeast', terminal: 'T1', runway: 'RWY 20/02', xPct: 79.3, yPct: 38.6, climate: 'Valley Mist', lat: 26.106, lon: 91.586 },
  IXB: { iata: 'IXB', city: 'Bagdogra', name: 'Bagdogra', region: 'Northeast', terminal: 'T1', runway: 'RWY 36/18', xPct: 69.2, yPct: 37.0, climate: 'Foothill Clouds', lat: 26.681, lon: 88.329 },
};

export const INDIA_CARRIERS = {
  AL: {
    code: 'AL',
    key: 'air_a_desk',
    name: 'AirA (AeroVayu)',
    shortName: 'AeroVayu',
    fleet: 'A320-class',
    baggageKg: 15,
    cabinKg: 7,
    mctMin: 60,
    policySummary: 'Free rebooking within 24h on AL flights or full demo refund on cancellations; 15 kg checked + 7 kg cabin.',
    refundRule: 'Zero cancellation fee on disrupted AL flights; instant bank or 12-month credit shell.',
  },
  SB: {
    code: 'SB',
    key: 'air_b_desk',
    name: 'AirB (SkyBridge Air)',
    shortName: 'SkyBridge Air',
    fleet: 'A320neo-class',
    baggageKg: 15,
    cabinKg: 7,
    mctMin: 55,
    policySummary: 'Competitive dynamic trunk fares; instant wallet credit (18-month validity) or fare-locked rebooking.',
    refundRule: 'Wallet credit issued in 15 min (18-month validity) or standard bank refund in 5-7 demo days.',
  },
  MR: {
    code: 'MR',
    key: 'air_c_desk',
    name: 'AirC (Meridian Regional)',
    shortName: 'Meridian Regional',
    fleet: 'ATR-72 / Q400-class',
    baggageKg: 15,
    cabinKg: 7,
    mctMin: 75,
    policySummary: 'Regional Tier-2/3 feeder routes; 15 kg trunk / 12 kg regional light baggage; self-transfer & meal/hotel notes.',
    refundRule: 'Meal voucher after 2h delay; hotel & ground transfer coordination on >6h overnight disruption; cargo unavailable.',
  },
};

const IATA_LIST = Object.keys(INDIA_AIRPORTS);
const STORAGE_KEY = 'aerolink_india_engine_v1';
const CHANNEL_NAME = 'aerolink-india-feed-v1';

// Deterministic Mulberry32 PRNG
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function fmtIST(ms) {
  const d = new Date(ms + 19800000); // UTC + 05:30
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} IST`;
}

function fmtISO(ms) {
  return new Date(ms).toISOString();
}

function computeFlightDurationMin(origin, destination, carrierCode) {
  const km = haversineKm(INDIA_AIRPORTS[origin], INDIA_AIRPORTS[destination]);
  const cruiseKmh = carrierCode === 'MR' ? 510 : 760;
  return Math.max(45, Math.round((km / cruiseKmh) * 60 + 28));
}

function computeDemoFare(origin, destination, carrierCode, rand) {
  const km = haversineKm(INDIA_AIRPORTS[origin], INDIA_AIRPORTS[destination]);
  const base = 2600 + km * 3.4;
  const mult = carrierCode === 'SB' ? 0.94 : carrierCode === 'MR' ? 1.04 : 1.0;
  const jitter = 0.9 + rand() * 0.22;
  return Math.round(Math.min(11800, Math.max(3200, base * mult * jitter)) / 50) * 50;
}

function computeLifecycleStatus(depMs, arrMs, nowMs, baseStatus, delayMin) {
  if (baseStatus === 'CANCELLED') return 'CANCELLED';
  if (baseStatus === 'DIVERTED') return 'DIVERTED';
  const effDep = depMs + delayMin * 60000;
  const minToDep = (effDep - nowMs) / 60000;
  const minToArr = (arrMs + delayMin * 60000 - nowMs) / 60000;
  if (minToArr <= 0) return 'LANDED';
  if (minToArr <= 20) return 'ARRIVING';
  if (minToDep <= 0) return 'IN AIR';
  if (minToDep <= 12) return 'LAST CALL';
  if (minToDep <= 40) return 'BOARDING';
  if (minToDep <= 120) return 'CHECK-IN';
  if (delayMin >= 15) return 'DELAYED';
  return 'SCHEDULED';
}

const TRUNK_CORRIDORS = [
  ['BOM', 'DEL'], ['DEL', 'BOM'], ['BOM', 'BLR'], ['BLR', 'DEL'], ['DEL', 'HYD'],
  ['BOM', 'HYD'], ['DEL', 'CCU'], ['BOM', 'CCU'], ['BLR', 'BOM'], ['MAA', 'DEL'],
  ['MAA', 'BLR'], ['HYD', 'BLR'], ['CCU', 'BLR'], ['BOM', 'AMD'], ['BOM', 'GOI'],
  ['DEL', 'JAI'], ['DEL', 'LKO'], ['DEL', 'IXC'], ['DEL', 'SXR'], ['DEL', 'ATQ'],
  ['BOM', 'PNQ'], ['BOM', 'IDR'], ['BOM', 'NAG'], ['CCU', 'GAU'], ['CCU', 'IXB'],
  ['CCU', 'PAT'], ['CCU', 'BBI'], ['BLR', 'COK'], ['BLR', 'TRV'], ['DEL', 'VNS'],
  ['HYD', 'MAA'], ['AMD', 'DEL'], ['GOI', 'BLR'], ['COK', 'BOM'], ['GAU', 'DEL'],
];

class IndiaFlightEngine {
  constructor() {
    this.live = true;
    this.weatherOnline = true;
    this.timer = null;
    this.listeners = new Set();
    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    this.state = this.initState();
    if (this.channel) {
      this.channel.onmessage = (ev) => {
        if (ev?.data?.type === 'SYNC_STATE' && ev.data.state) {
          this.state.weatherOnline = ev.data.state.weatherOnline;
          this.state.gateConflicts = ev.data.state.gateConflicts;
          this.state.bookings = ev.data.state.bookings;
          this.notify();
        }
      };
    }
  }

  initState() {
    const nowMs = Date.now();
    const saved = this.loadSaved();
    const flights = this.buildInitialBoard(nowMs);
    const gateConflicts = saved?.gateConflicts || this.buildInitialConflicts(nowMs);
    const weather = this.buildWeatherMap(nowMs);
    const bookings = saved?.bookings || [];
    this.weatherOnline = saved?.weatherOnline ?? true;
    return {
      schemaVersion: 2,
      updatedAt: fmtISO(nowMs),
      flights,
      gateConflicts,
      weather,
      bookings,
    };
  }

  loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.schemaVersion === 2 ? parsed : null;
    } catch {
      return null;
    }
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        schemaVersion: 2,
        weatherOnline: this.weatherOnline,
        gateConflicts: this.state.gateConflicts,
        bookings: this.state.bookings,
        updatedAt: this.state.updatedAt,
      }));
      this.channel?.postMessage({
        type: 'SYNC_STATE',
        state: {
          weatherOnline: this.weatherOnline,
          gateConflicts: this.state.gateConflicts,
          bookings: this.state.bookings,
        },
      });
    } catch {
      // Ignore storage quota or sandbox restrictions
    }
  }

  buildFlightRecord({ flightNo, carrier, origin, destination, depMs, statusOverride, delayMin = 0, gate, belt, rand }) {
    const durMin = computeFlightDurationMin(origin, destination, carrier);
    const arrMs = depMs + durMin * 60000;
    const oInfo = INDIA_AIRPORTS[origin];
    const cInfo = INDIA_CARRIERS[carrier];
    const nowMs = Date.now();
    const status = computeFlightDurationAndStatus(depMs, arrMs, nowMs, statusOverride, delayMin);
    const isRegionalLight = carrier === 'MR' && durMin < 80;
    return {
      flightNo,
      flight_id: flightNo,
      carrier,
      carrierName: cInfo.name,
      origin,
      destination,
      from: origin,
      to: destination,
      depIST: fmtIST(depMs),
      arrIST: fmtIST(arrMs),
      depUTC: fmtISO(depMs),
      arrUTC: fmtISO(arrMs),
      depMs,
      arrMs,
      terminal: oInfo.terminal.split(' / ')[0],
      gate: gate || `Gate ${10 + Math.floor(rand() * 14)}`,
      belt: belt || `Belt ${1 + Math.floor(rand() * 6)}`,
      status,
      flight_status: status,
      delayMin,
      fareINR: computeDemoFare(origin, destination, carrier, rand),
      fare_inr: computeDemoFare(origin, destination, carrier, rand),
      seatsLeft: status === 'CANCELLED' ? 0 : 3 + Math.floor(rand() * 24),
      seats: status === 'CANCELLED' ? 0 : 3 + Math.floor(rand() * 24),
      baggageKg: isRegionalLight ? 12 : cInfo.baggageKg,
      cabinKg: cInfo.cabinKg,
      aircraft: cInfo.fleet,
      mctMin: cInfo.mctMin,
      synthetic: true,
      source: cInfo.key,
      updated_at: fmtISO(nowMs),
      verification_status: status === 'CANCELLED' ? 'Confirmed' : 'Provider-reported',
    };
  }

  buildInitialBoard(nowMs) {
    const minuteBucket = Math.floor(nowMs / 60000);
    const rand = mulberry32(minuteBucket ^ 0x4145524f);
    const flights = [];

    // 1. Pinned Deterministic Core Scenarios (Always Present)
    flights.push(this.buildFlightRecord({
      flightNo: 'AL101', carrier: 'AL', origin: 'BOM', destination: 'DEL',
      depMs: nowMs + 45 * 60000, statusOverride: 'CANCELLED', delayMin: 0, gate: 'Gate 12', belt: 'Belt 2', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'AL105', carrier: 'AL', origin: 'BOM', destination: 'DEL',
      depMs: nowMs + 110 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 12', belt: 'Belt 3', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'AL108', carrier: 'AL', origin: 'BOM', destination: 'DEL',
      depMs: nowMs + 85 * 60000, statusOverride: 'DELAYED', delayMin: 25, gate: 'Gate 12', belt: 'Belt 4', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'AL119', carrier: 'AL', origin: 'BOM', destination: 'DEL',
      depMs: nowMs + 220 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 15', belt: 'Belt 1', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'AL220', carrier: 'AL', origin: 'DEL', destination: 'IXC',
      depMs: nowMs + 295 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 21', belt: 'Belt 5', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'SB204', carrier: 'SB', origin: 'BOM', destination: 'DEL',
      depMs: nowMs + 95 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 14', belt: 'Belt 2', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'SB218', carrier: 'SB', origin: 'BOM', destination: 'DEL',
      depMs: nowMs + 175 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 16', belt: 'Belt 3', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'MR312', carrier: 'MR', origin: 'BOM', destination: 'AMD',
      depMs: nowMs + 130 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 08', belt: 'Belt 1', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'MR314', carrier: 'MR', origin: 'AMD', destination: 'DEL',
      depMs: nowMs + 280 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 04', belt: 'Belt 2', rand,
    }));
    flights.push(this.buildFlightRecord({
      flightNo: 'MR501', carrier: 'MR', origin: 'BOM', destination: 'IDR',
      depMs: nowMs + 150 * 60000, statusOverride: null, delayMin: 0, gate: 'Gate 09', belt: 'Belt 1', rand,
    }));

    // 2. Rolling India-only Domestic Flights (~96 additional flights across -2h to +14h)
    const usedNums = new Set(flights.map((f) => f.flightNo));
    const carriers = ['AL', 'SB', 'MR'];
    for (let i = 0; i < 96; i++) {
      const carrier = carriers[i % 3];
      const corr = TRUNK_CORRIDORS[i % TRUNK_CORRIDORS.length];
      let origin = corr[0];
      let destination = corr[1];
      if (i >= TRUNK_CORRIDORS.length) {
        origin = IATA_LIST[Math.floor(rand() * IATA_LIST.length)];
        destination = IATA_LIST[Math.floor(rand() * IATA_LIST.length)];
        if (origin === destination) {
          destination = IATA_LIST[(IATA_LIST.indexOf(origin) + 5) % IATA_LIST.length];
        }
      }
      let num;
      do {
        const base = carrier === 'AL' ? 100 : carrier === 'SB' ? 200 : 300;
        num = `${carrier}${base + 20 + Math.floor(rand() * 750)}`;
      } while (usedNums.has(num));
      usedNums.add(num);

      // Spread departures across -120 min to +840 min (-2h to +14h)
      const offsetMin = -110 + Math.round((i / 95) * 950 + (rand() - 0.5) * 25);
      const depMs = nowMs + offsetMin * 60000;
      const roll = rand();
      const delayMin = roll < 0.14 ? 20 + Math.floor(rand() * 45) : 0;
      const statusOverride = roll < 0.03 ? 'DIVERTED' : null;
      flights.push(this.buildFlightRecord({
        flightNo: num,
        carrier,
        origin,
        destination,
        depMs,
        statusOverride,
        delayMin,
        rand,
      }));
    }

    flights.sort((a, b) => a.depMs - b.depMs);
    return flights;
  }

  buildInitialConflicts(nowMs) {
    return [
      {
        id: 'BOM-G12-G18',
        airport: 'BOM',
        flightNo: 'AL108',
        secondaryFlight: 'AL105',
        airlineGate: 'Gate 12',
        airportGate: 'Gate 18',
        airlineUpdated: fmtIST(nowMs - 14 * 60000),
        airportUpdated: fmtIST(nowMs - 4 * 60000),
        turnaroundMinLeft: 28,
        status: 'CONFLICT',
        resolvedGate: null,
        note: 'Airline desk copy lists Gate 12 while BOM Airport Operations moved departure to Gate 18 due to widebody turnaround.',
        synthetic: true,
        source: 'airport_desk',
        updated_at: fmtISO(nowMs),
        verification_status: 'Unverified',
      },
    ];
  }

  buildWeatherMap(nowMs) {
    const map = {};
    IATA_LIST.forEach((iata, idx) => {
      const a = INDIA_AIRPORTS[iata];
      const isBom = iata === 'BOM';
      const windKt = isBom ? 22 : 8 + (idx % 11);
      const visM = isBom ? 2100 : 4500 + (idx % 5) * 900;
      const rainMm = isBom ? 18 : idx % 4 === 0 ? 4 : 0;
      const ceilingFt = isBom ? 1400 : 3200 + (idx % 4) * 800;
      map[iata] = {
        iata,
        city: a.city,
        condition: a.climate,
        windKt,
        windDirDeg: (210 + idx * 17) % 360,
        visibilityM: visM,
        ceilingFt,
        rainMmHr: rainMm,
        pressureHpa: 1006 + (idx % 9),
        diversionAdvisory: isBom && windKt >= 20 ? 'High monsoon crosswind — JAI alternate standby for DEL-bound traffic' : 'Normal domestic ops',
        metar: `${iata} ${String(new Date(nowMs).getUTCHours()).padStart(2, '0')}30Z ${(210 + idx * 17) % 360}${String(windKt).padStart(2, '0')}KT ${visM}M ${rainMm > 0 ? '+RA ' : ''}BKN0${Math.round(ceilingFt / 100)} Q${1006 + (idx % 9)}`,
        synthetic: true,
        source: 'airport_desk',
        updated_at: fmtISO(nowMs),
        verification_status: 'Provider-reported',
      };
    });
    return map;
  }

  tick() {
    const nowMs = Date.now();
    const rand = mulberry32(Math.floor(nowMs / 1000) ^ 0x55aa);
    this.state.updatedAt = fmtISO(nowMs);

    // Retire flights landed > 90 min ago (except pinned scenarios) & spawn replacement +10h..+14h flights
    const pinned = new Set(['AL101', 'AL105', 'AL108', 'AL119', 'AL220', 'SB204', 'SB218', 'MR312', 'MR314', 'MR501']);
    const active = [];
    let retiredCount = 0;

    for (const f of this.state.flights) {
      const landedAgeMin = (nowMs - (f.arrMs + f.delayMin * 60000)) / 60000;
      if (!pinned.has(f.flightNo) && landedAgeMin > 90) {
        retiredCount++;
        continue;
      }
      const nextStatus = computeLifecycleStatus(f.depMs, f.arrMs, nowMs, f.status === 'CANCELLED' ? 'CANCELLED' : f.status === 'DIVERTED' ? 'DIVERTED' : null, f.delayMin);
      let seatsLeft = f.seatsLeft;
      let fareINR = f.fareINR;
      if (nextStatus !== 'CANCELLED' && nextStatus !== 'LANDED' && rand() < 0.22) {
        seatsLeft = Math.max(1, Math.min(32, seatsLeft + (rand() < 0.55 ? -1 : 1)));
        fareINR = Math.max(3200, Math.min(11800, fareINR + (rand() < 0.5 ? 50 : -50)));
      }
      active.push({
        ...f,
        status: nextStatus,
        flight_status: nextStatus,
        seatsLeft,
        seats: seatsLeft,
        fareINR,
        fare_inr: fareINR,
        updated_at: fmtISO(nowMs),
      });
    }

    const usedNums = new Set(active.map((f) => f.flightNo));
    const carriers = ['AL', 'SB', 'MR'];
    for (let i = 0; i < retiredCount; i++) {
      const carrier = carriers[(retiredCount + i) % 3];
      const corr = TRUNK_CORRIDORS[Math.floor(rand() * TRUNK_CORRIDORS.length)];
      let num;
      do {
        const base = carrier === 'AL' ? 100 : carrier === 'SB' ? 200 : 300;
        num = `${carrier}${base + 20 + Math.floor(rand() * 750)}`;
      } while (usedNums.has(num));
      usedNums.add(num);
      const depMs = nowMs + (600 + Math.floor(rand() * 240)) * 60000;
      active.push(this.buildFlightRecord({
        flightNo: num, carrier, origin: corr[0], destination: corr[1], depMs, delayMin: 0, rand,
      }));
    }

    active.sort((a, b) => a.depMs - b.depMs);
    this.state.flights = active;

    // Update weather telemetry gently
    Object.values(this.state.weather).forEach((w) => {
      const isBom = w.iata === 'BOM';
      const deltaW = rand() < 0.5 ? -1 : 1;
      w.windKt = Math.max(isBom ? 16 : 4, Math.min(isBom ? 29 : 18, w.windKt + deltaW));
      w.visibilityM = Math.max(isBom ? 1600 : 3200, Math.min(9000, w.visibilityM + (rand() < 0.5 ? -100 : 100)));
      w.updated_at = fmtISO(nowMs);
    });

    // Update gate conflict turnaround timer
    this.state.gateConflicts.forEach((gc) => {
      if (gc.status === 'CONFLICT') {
        gc.turnaroundMinLeft = Math.max(5, gc.turnaroundMinLeft - 1);
      }
      gc.updated_at = fmtISO(nowMs);
    });

    this.notify();
  }

  startLiveTick(intervalMs = 9000) {
    if (this.timer) return;
    this.live = true;
    this.timer = setInterval(() => {
      if (this.live) this.tick();
    }, intervalMs);
  }

  stopLiveTick() {
    this.live = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.notify();
  }

  setLive(flag) {
    if (flag) {
      this.live = true;
      this.startLiveTick(9000);
    } else {
      this.stopLiveTick();
    }
    this.notify();
  }

  isLive() {
    return this.live;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach((fn) => {
      try { fn(this); } catch {}
    });
  }

  // --- Public Query & Action API ---
  getAirports() {
    return INDIA_AIRPORTS;
  }

  getCarriers() {
    return INDIA_CARRIERS;
  }

  getFlights({ carrier, origin, destination, status, query } = {}) {
    const q = String(query || '').trim().toLowerCase();
    return this.state.flights.filter((f) => {
      if (carrier && f.carrier !== carrier.toUpperCase()) return false;
      if (origin && f.origin !== origin.toUpperCase()) return false;
      if (destination && f.destination !== destination.toUpperCase()) return false;
      if (status && f.status !== status.toUpperCase()) return false;
      if (q) {
        const hay = `${f.flightNo} ${f.carrierName} ${f.origin} ${f.destination} ${INDIA_AIRPORTS[f.origin]?.city} ${INDIA_AIRPORTS[f.destination]?.city} ${f.status} ${f.gate}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  getFlightByNumber(flightNo) {
    const id = String(flightNo || '').trim().toUpperCase();
    return this.state.flights.find((f) => f.flightNo === id) || null;
  }

  getAirportBoard(iata = 'BOM', direction = 'ALL') {
    const code = String(iata || 'BOM').trim().toUpperCase();
    return this.state.flights.filter((f) => {
      if (direction === 'DEPARTURES') return f.origin === code;
      if (direction === 'ARRIVALS') return f.destination === code;
      return f.origin === code || f.destination === code;
    });
  }

  getWeather(iata = 'BOM') {
    const code = String(iata || 'BOM').trim().toUpperCase();
    if (!this.weatherOnline) {
      return {
        online: false,
        iata: code,
        synthetic: true,
        source: 'airport_desk',
        updated_at: fmtISO(Date.now()),
        verification_status: 'Unverified',
        error: `Live weather feed for ${code} is currently OFFLINE (simulated outage). Do not assume weather caused a delay without linked_flight telemetry.`,
      };
    }
    return {
      online: true,
      ...(this.state.weather[code] || this.state.weather.BOM),
    };
  }

  setWeatherOnline(online) {
    this.weatherOnline = Boolean(online);
    this.saveState();
    this.notify();
    return this.weatherOnline;
  }

  getGateConflicts(iata = 'BOM') {
    const code = String(iata || 'BOM').trim().toUpperCase();
    return this.state.gateConflicts.filter((g) => !code || g.airport === code);
  }

  resolveGateConflict(id, gate = 'Gate 18') {
    const gc = this.state.gateConflicts.find((g) => g.id === id);
    if (!gc) return null;
    gc.status = 'RESOLVED';
    gc.resolvedGate = gate;
    gc.verification_status = 'Confirmed';
    gc.updated_at = fmtISO(Date.now());
    const flight = this.getFlightByNumber(gc.flightNo);
    if (flight) {
      flight.gate = gate;
      flight.verification_status = 'Confirmed';
    }
    this.saveState();
    this.notify();
    return gc;
  }

  getRecoveryOptions(flightNo = 'AL101') {
    const id = String(flightNo || 'AL101').trim().toUpperCase();
    const target = this.getFlightByNumber(id);
    const origin = target?.origin || 'BOM';
    const dest = target?.destination || 'DEL';
    const alternates = this.state.flights.filter(
      (f) => f.flightNo !== id && f.status !== 'CANCELLED' && f.origin === origin && (f.destination === dest || f.flightNo === 'MR312')
    );
    return {
      flightNo: id,
      origin,
      destination: dest,
      disruptedFlight: target,
      options: alternates.slice(0, 6).map((f) => ({
        flightNo: f.flightNo,
        carrier: f.carrierName,
        route: `${f.origin} -> ${f.destination}`,
        depIST: f.depIST,
        arrIST: f.arrIST,
        fareINR: f.fareINR,
        seatsLeft: f.seatsLeft,
        gate: f.gate,
        note: f.carrier === 'MR' ? 'Self-transfer via AMD/IDR; meal voucher included on >2h wait' : INDIA_CARRIERS[f.carrier].refundRule,
      })),
      synthetic: true,
      source: 'aerolink_india_engine',
      updated_at: fmtISO(Date.now()),
      verification_status: 'Confirmed',
    };
  }

  bookFlight({ flightNo, passengerName = 'Aarav Mehta', seat = '12A', baggageKg = 15, assistance = 'None' }) {
    const f = this.getFlightByNumber(flightNo);
    if (!f || f.status === 'CANCELLED') {
      return { ok: false, reason: `${flightNo} is unavailable or cancelled.` };
    }
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
    const pnr = `${f.carrier}${suffix}`;
    const booking = {
      pnr,
      passengerName,
      flightNo: f.flightNo,
      carrier: f.carrierName,
      origin: f.origin,
      destination: f.destination,
      depIST: f.depIST,
      arrIST: f.arrIST,
      terminal: f.terminal,
      gate: f.gate,
      belt: f.belt,
      seat,
      baggageKg,
      assistance,
      status: f.status,
      fareINR: f.fareINR,
      synthetic: true,
      updated_at: fmtISO(Date.now()),
    };
    this.state.bookings.unshift(booking);
    if (f.seatsLeft > 0) f.seatsLeft -= 1;
    this.saveState();
    this.notify();
    return { ok: true, booking };
  }

  rebookPNR(pnr, targetFlightNo) {
    const b = this.state.bookings.find((x) => x.pnr === pnr);
    const f = this.getFlightByNumber(targetFlightNo);
    if (!b || !f || f.status === 'CANCELLED') return { ok: false, reason: 'PNR or target flight unavailable.' };
    b.flightNo = f.flightNo;
    b.carrier = f.carrierName;
    b.origin = f.origin;
    b.destination = f.destination;
    b.depIST = f.depIST;
    b.arrIST = f.arrIST;
    b.terminal = f.terminal;
    b.gate = f.gate;
    b.status = f.status;
    b.updated_at = fmtISO(Date.now());
    this.saveState();
    this.notify();
    return { ok: true, booking: b };
  }

  getBookings() {
    return this.state.bookings;
  }

  getNetworkStats(carrierFilter = null) {
    const list = carrierFilter
      ? this.state.flights.filter((f) => f.carrier === carrierFilter.toUpperCase())
      : this.state.flights;
    const total = list.length;
    const disrupted = list.filter((f) => f.status === 'DELAYED' || f.status === 'CANCELLED' || f.status === 'DIVERTED').length;
    const onTimePct = total ? Math.round(((total - disrupted) / total) * 100) : 100;
    const fares = list.filter((f) => f.status !== 'CANCELLED').map((f) => f.fareINR);
    const lowestFareINR = fares.length ? Math.min(...fares) : 3500;
    const corridors = new Set(list.map((f) => `${f.origin}-${f.destination}`)).size;
    return {
      totalFlights: total,
      onTimePct,
      disrupted,
      lowestFareINR,
      activeCorridors: corridors,
      airportCount: IATA_LIST.length,
      live: this.live,
      updated_at: this.state.updatedAt,
      synthetic: true,
    };
  }
}

function computeFlightDurationAndStatus(depMs, arrMs, nowMs, statusOverride, delayMin) {
  return computeLifecycleStatus(depMs, arrMs, nowMs, statusOverride, delayMin);
}

export const indiaEngine = new IndiaFlightEngine();
indiaEngine.startLiveTick(9000);
