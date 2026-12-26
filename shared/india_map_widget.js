import { INDIA_AIRPORTS } from './india_flight_engine.js';

export function renderIndiaMapWidget(container, {
  flights = [],
  selectedAirport = 'BOM',
  selectedFlightNo = null,
  onSelectAirport,
  onSelectFlight,
} = {}) {
  if (!container) return;

  const activeFlights = flights.filter((f) => f.origin && f.destination && INDIA_AIRPORTS[f.origin] && INDIA_AIRPORTS[f.destination]);
  const highlighted = activeFlights.slice(0, 26);

  const arcsSvg = highlighted.map((f) => {
    const a = INDIA_AIRPORTS[f.origin];
    const b = INDIA_AIRPORTS[f.destination];
    const mx = (a.xPct + b.xPct) / 2 + (a.yPct - b.yPct) * 0.12;
    const my = (a.yPct + b.yPct) / 2 - Math.abs(b.xPct - a.xPct) * 0.14;
    const isSel = selectedFlightNo === f.flightNo || f.origin === selectedAirport || f.destination === selectedAirport;
    const isDisrupted = f.status === 'CANCELLED' || f.status === 'DELAYED' || f.status === 'DIVERTED';
    const cls = ['map-arc', isSel ? 'is-active' : '', isDisrupted ? 'is-disrupted' : ''].filter(Boolean).join(' ');
    return `<path class="${cls}" data-flight="${f.flightNo}" d="M ${a.xPct} ${a.yPct} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.xPct} ${b.yPct}" />`;
  }).join('');

  // Progress dot for selected flight if IN AIR
  let progressSvg = '';
  const selFlight = activeFlights.find((f) => f.flightNo === selectedFlightNo);
  if (selFlight) {
    const a = INDIA_AIRPORTS[selFlight.origin];
    const b = INDIA_AIRPORTS[selFlight.destination];
    const now = Date.now();
    const t = Math.max(0.08, Math.min(0.92, (now - selFlight.depMs) / Math.max(selFlight.arrMs - selFlight.depMs, 1)));
    const mx = (a.xPct + b.xPct) / 2 + (a.yPct - b.yPct) * 0.12;
    const my = (a.yPct + b.yPct) / 2 - Math.abs(b.xPct - a.xPct) * 0.14;
    const px = (1 - t) * (1 - t) * a.xPct + 2 * (1 - t) * t * mx + t * t * b.xPct;
    const py = (1 - t) * (1 - t) * a.yPct + 2 * (1 - t) * t * my + t * t * b.yPct;
    progressSvg = `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.7" fill="#2F63FF" stroke="#FFFFFF" stroke-width="0.5" />`;
  }

  const nodesSvg = Object.values(INDIA_AIRPORTS).map((ap) => {
    const isSel = ap.iata === selectedAirport;
    return `
      <g class="map-node ${isSel ? 'is-selected' : ''}" data-iata="${ap.iata}" tabindex="0" role="button" aria-label="${ap.iata} ${ap.city}">
        <circle cx="${ap.xPct}" cy="${ap.yPct}" r="${isSel ? 2.1 : 1.45}" />
        <text x="${(ap.xPct + 2.2).toFixed(1)}" y="${(ap.yPct + 0.9).toFixed(1)}">${ap.iata}</text>
      </g>
    `;
  }).join('');

  const apInfo = INDIA_AIRPORTS[selectedAirport] || INDIA_AIRPORTS.BOM;
  const apFlights = activeFlights.filter((f) => f.origin === apInfo.iata || f.destination === apInfo.iata).slice(0, 6);

  container.innerHTML = `
    <div class="india-map-layout">
      <div class="india-map-frame">
        <img src="./shared_assets/india_route_map.png" alt="India Domestic Route Map">
        <svg class="india-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          ${arcsSvg}
          ${progressSvg}
          ${nodesSvg}
        </svg>
      </div>
      <div class="ed-subcard" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <span class="ed-hero-eyebrow">${apInfo.region} INDIA HUB // ${apInfo.terminal}</span>
          <h3 style="margin:4px 0 2px;font-size:20px;">${apInfo.iata} &mdash; ${apInfo.city}</h3>
          <p>${apInfo.name} &middot; ${apInfo.runway} &middot; ${apInfo.climate}</p>
        </div>
        <div class="ed-table-wrap">
          <table class="ed-table">
            <thead>
              <tr><th>Flight</th><th>Route</th><th>Dep IST</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${apFlights.map((f) => `
                <tr data-map-flight="${f.flightNo}" class="${selectedFlightNo === f.flightNo ? 'is-selected' : ''}">
                  <td><strong>${f.flightNo}</strong></td>
                  <td>${f.origin} &rarr; ${f.destination}</td>
                  <td>${f.depIST}</td>
                  <td><span class="pill pill-${f.status.toLowerCase().includes('cancel') ? 'cancelled' : f.status.toLowerCase().includes('delay') ? 'delayed' : 'confirmed'}">${f.status}</span></td>
                </tr>
              `).join('') || '<tr><td colspan="4">No flights for selected filter.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('.map-node[data-iata]').forEach((node) => {
    const pick = () => onSelectAirport?.(node.getAttribute('data-iata'));
    node.addEventListener('click', pick);
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick();
      }
    });
  });

  container.querySelectorAll('tr[data-map-flight]').forEach((row) => {
    row.addEventListener('click', () => onSelectFlight?.(row.getAttribute('data-map-flight')));
  });
}

export function renderFlightTrackerStrip(container, flight) {
  if (!container || !flight) return;
  const now = Date.now();
  const pct = flight.status === 'LANDED' ? 100 : flight.status === 'SCHEDULED' || flight.status === 'CHECK-IN' ? 8 : Math.round(Math.max(12, Math.min(92, ((now - flight.depMs) / Math.max(flight.arrMs - flight.depMs, 1)) * 100)));
  container.innerHTML = `
    <div class="tracker-strip">
      <div>
        <div class="tracker-iata">${flight.origin}</div>
        <div class="tracker-time">${flight.depIST} &middot; ${flight.terminal}</div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-family:'JetBrains Mono',monospace;font-size:11.5px;margin-bottom:6px;">
          <span>${flight.flightNo} &middot; ${flight.aircraft}</span>
          <span>${flight.gate} &middot; ${flight.belt} &middot; ${flight.status}</span>
        </div>
        <div class="tracker-track">
          <div class="tracker-fill" style="width:${pct}%"></div>
          <div class="tracker-dot" style="left:${pct}%"></div>
        </div>
      </div>
      <div style="text-align:right;">
        <div class="tracker-iata">${flight.destination}</div>
        <div class="tracker-time">${flight.arrIST}</div>
      </div>
    </div>
  `;
}

export function renderBoardingPassCard(container, booking) {
  if (!container || !booking) return;
  // Deterministic SVG barcode bars from PNR string
  let bars = '';
  let x = 2;
  for (let i = 0; i < 24; i++) {
    const code = booking.pnr.charCodeAt(i % booking.pnr.length) + i * 7;
    const w = (code % 3) + 1;
    bars += `<rect x="${x}" y="0" width="${w}" height="32" fill="#FFFFFF" />`;
    x += w + ((code % 2) + 1.5);
  }
  container.innerHTML = `
    <div class="boarding-pass">
      <div class="bp-main">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="ed-hero-eyebrow">${booking.carrier} // SYNTHETIC BOARDING PASS</span>
          <span class="pill pill-simulated">PNR ${booking.pnr}</span>
        </div>
        <div class="bp-route">${booking.origin} &rarr; ${booking.destination}</div>
        <div class="bp-meta-grid">
          <div><span>Flight</span><strong>${booking.flightNo}</strong></div>
          <div><span>Departure</span><strong>${booking.depIST}</strong></div>
          <div><span>Gate / Term</span><strong>${booking.gate} / ${booking.terminal}</strong></div>
          <div><span>Seat / Bag</span><strong>${booking.seat} / ${booking.baggageKg}kg</strong></div>
        </div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:12px;color:#555555;">
          Passenger: <strong>${booking.passengerName}</strong> &middot; Assistance: ${booking.assistance} &middot; Status: ${booking.status}
        </div>
      </div>
      <div class="bp-stub">
        <div>
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:rgba(255,255,255,0.65);">BOARDING STUB</div>
          <div style="font-family:'Anton',sans-serif;font-size:24px;color:#2F63FF;">${booking.pnr}</div>
          <div style="font-family:'JetBrains Mono',monospace;font-size:12px;">${booking.flightNo} &middot; SEAT ${booking.seat}</div>
        </div>
        <svg viewBox="0 0 110 32" style="width:100%;height:34px;" aria-label="Synthetic Boarding Pass Barcode">${bars}</svg>
      </div>
    </div>
  `;
}
