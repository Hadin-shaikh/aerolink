/**
 * AeroLink Live Aviation Telemetry & State Engine (Synthetic Demo Data)
 * Continuously ticks UTC/IST timestamps, minor dynamic fare/seat fluctuations,
 * and live weather telemetry every 4 seconds while preserving deterministic scenarios.
 */
export function startLiveTelemetry(appInstance, onTick) {
  if (!appInstance || !appInstance.data) return;

  const tick = () => {
    const now = new Date();
    const iso = now.toISOString();
    const ist = new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(11, 19) + ' IST';
    appInstance.data.updated_at = iso;
    appInstance.data.last_updated = `${iso.slice(0, 16).replace('T', ' ')} UTC (${ist})`;

    if (Array.isArray(appInstance.data.flights)) {
      for (const f of appInstance.data.flights) {
        if (f.flight_status !== 'Cancelled' && typeof f.seats === 'number') {
          const delta = Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
          f.seats = Math.max(1, Math.min(48, f.seats + delta));
        }
        if (typeof f.fare_inr === 'number' && !['AL101', 'AL108', 'AL220'].includes(f.flight_id)) {
          const fDelta = Math.random() < 0.3 ? (Math.random() < 0.5 ? -50 : 50) : 0;
          f.fare_inr = Math.max(3200, f.fare_inr + fDelta);
        }
        if (f.verification_status !== 'Unverified') {
          f.updated_at = iso;
        }
      }
    }

    if (Array.isArray(appInstance.data.weather)) {
      for (const w of appInstance.data.weather) {
        w.wind_kt = 8 + Math.floor(Math.random() * 14);
        w.visibility_km = w.airport === 'BOM' ? (2.4 + Math.random() * 1.2).toFixed(1) : (7.0 + Math.random() * 3.0).toFixed(1);
        w.rain_mm_hr = w.condition.includes('rain') ? (6 + Math.floor(Math.random() * 12)) : 0;
        w.updated_at = iso;
      }
    }

    if (typeof onTick === 'function') onTick();
  };

  tick();
  return setInterval(tick, 4000);
}

export function createSyntheticPNR(flightId, carrier) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let pnr = 'AL';
  for (let i = 0; i < 4; i++) pnr += chars[Math.floor(Math.random() * chars.length)];
  const seat = `${10 + Math.floor(Math.random() * 18)}${['A', 'C', 'D', 'F'][Math.floor(Math.random() * 4)]}`;
  return {
    synthetic: true,
    pnr,
    flight_id: flightId,
    carrier,
    seat,
    boarding_status: 'Provisional (Airline review required)',
    created_at: new Date().toISOString(),
  };
}
