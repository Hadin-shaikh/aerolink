import { indiaEngine, INDIA_AIRPORTS, INDIA_CARRIERS } from './india_flight_engine.js';
import { renderIndiaMapWidget, renderFlightTrackerStrip, renderBoardingPassCard } from './india_map_widget.js';

function statusPillClass(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('cancel') || s.includes('conflict')) return 'pill-cancelled';
  if (s.includes('delay') || s.includes('divert')) return 'pill-delayed';
  if (s.includes('confirm') || s.includes('land') || s.includes('in air')) return 'pill-confirmed';
  return 'pill-provider';
}

export function mountAirlineApp(carrierCode) {
  const carrier = INDIA_CARRIERS[carrierCode];
  let selectedFlightNo = carrierCode === 'AL' ? 'AL108' : carrierCode === 'SB' ? 'SB204' : 'MR312';
  let selectedAirport = 'BOM';
  let query = '';
  let statusFilter = '';

  const navBtns = Array.from(document.querySelectorAll('.ed-nav-btn'));
  const views = Array.from(document.querySelectorAll('.ed-view'));

  // Sidebar & Mobile drawer
  function activateView(btn) {
    const targetId = btn.getAttribute('aria-controls');
    navBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    views.forEach((v) => v.classList.toggle('is-active', v.id === targetId));
    document.querySelector('.ed-sidebar')?.classList.remove('is-open');
  }

  navBtns.forEach((btn) => btn.addEventListener('click', () => activateView(btn)));
  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
    document.querySelector('.ed-sidebar')?.classList.toggle('is-open');
  });

  // Quick prompts in Travel Assistant
  document.querySelectorAll('.prompt-btn[data-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.querySelector('#agent-app textarea, #agent-app input[type="text"], #ns-input');
      if (input) {
        input.value = btn.getAttribute('data-prompt') || '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
      }
    });
  });

  // Populate filter controls
  const searchEl = document.getElementById('flight-search');
  const statusEl = document.getElementById('status-filter');
  searchEl?.addEventListener('input', () => { query = searchEl.value; renderSchedule(); });
  statusEl?.addEventListener('change', () => { statusFilter = statusEl.value; renderSchedule(); });

  document.getElementById('live-toggle-btn')?.addEventListener('click', () => {
    indiaEngine.setLive(!indiaEngine.isLive());
    renderKPIs();
  });

  // Booking form
  document.getElementById('book-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const passengerName = document.getElementById('book-name')?.value || 'Aarav Mehta';
    const seat = document.getElementById('book-seat')?.value || '12A';
    const baggageKg = Number(document.getElementById('book-baggage')?.value || carrier.baggageKg);
    const assistance = document.getElementById('book-assist')?.value || 'None';
    const res = indiaEngine.bookFlight({ flightNo: selectedFlightNo, passengerName, seat, baggageKg, assistance });
    const msg = document.getElementById('book-result');
    if (res.ok) {
      if (msg) msg.textContent = `Synthetic PNR ${res.booking.pnr} confirmed on ${res.booking.flightNo} (${res.booking.origin} -> ${res.booking.destination}).`;
      renderBookings();
      renderSchedule();
    } else if (msg) {
      msg.textContent = res.reason;
    }
  });

  // Refund / wallet calculator
  document.getElementById('calc-fare')?.addEventListener('input', renderPolicies);

  function renderKPIs() {
    const stats = indiaEngine.getNetworkStats(carrierCode);
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('kpi-active', String(stats.totalFlights));
    set('kpi-ontime', `${stats.onTimePct}%`);
    set('kpi-disrupted', String(stats.disrupted));
    set('kpi-fare', `INR ${stats.lowestFareINR.toLocaleString('en-IN')}`);
    const now = new Date(Date.now() + 19800000);
    set('kpi-clock', `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')} IST`);
    const btn = document.getElementById('live-toggle-btn');
    if (btn) {
      btn.classList.toggle('is-live', stats.live);
      btn.innerHTML = `<span class="ed-live-sq"></span>${stats.live ? 'LIVE FEED' : 'PAUSED'}`;
    }
  }

  function renderSchedule() {
    const flights = indiaEngine.getFlights({ carrier: carrierCode, status: statusFilter || undefined, query });
    const tbody = document.getElementById('flights-body');
    if (tbody) {
      tbody.innerHTML = flights.map((f) => `
        <tr data-flight="${f.flightNo}" class="${f.flightNo === selectedFlightNo ? 'is-selected' : ''}">
          <td><strong>${f.flightNo}</strong></td>
          <td>${f.origin} &rarr; ${f.destination}</td>
          <td>${f.depIST}</td>
          <td>${f.arrIST}</td>
          <td>${f.terminal} / ${f.gate}</td>
          <td><span class="pill ${statusPillClass(f.status)}">${f.status}</span></td>
          <td>${f.seatsLeft}</td>
          <td>&#8377;${f.fareINR.toLocaleString('en-IN')}</td>
        </tr>
      `).join('') || '<tr><td colspan="8">No matching India domestic flights.</td></tr>';

      tbody.querySelectorAll('tr[data-flight]').forEach((row) => {
        row.addEventListener('click', () => {
          selectedFlightNo = row.getAttribute('data-flight');
          const f = indiaEngine.getFlightByNumber(selectedFlightNo);
          if (f) selectedAirport = f.origin;
          renderSchedule();
          renderTracker();
          renderMap();
        });
      });
    }
    renderTracker();
  }

  function renderTracker() {
    const f = indiaEngine.getFlightByNumber(selectedFlightNo) || indiaEngine.getFlights({ carrier: carrierCode })[0];
    if (f) {
      selectedFlightNo = f.flightNo;
      renderFlightTrackerStrip(document.getElementById('flight-tracker-strip'), f);
      const label = document.getElementById('selected-flight-label');
      if (label) label.textContent = `${f.flightNo} (${f.origin} -> ${f.destination} · ${f.depIST})`;
    }
  }

  function renderMap() {
    const carrierFlights = indiaEngine.getFlights({ carrier: carrierCode });
    renderIndiaMapWidget(document.getElementById('india-map-container'), {
      flights: carrierFlights,
      selectedAirport,
      selectedFlightNo,
      onSelectAirport: (iata) => { selectedAirport = iata; renderMap(); },
      onSelectFlight: (fno) => { selectedFlightNo = fno; renderTracker(); renderMap(); },
    });
  }

  function renderPolicies() {
    const rec = indiaEngine.getRecoveryOptions('AL101');
    const recEl = document.getElementById('recovery-options-list');
    if (recEl) {
      recEl.innerHTML = rec.options.map((o) => `
        <div class="ed-subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3>${o.flightNo} &mdash; ${o.carrier}</h3>
            <span class="pill pill-provider">&#8377;${o.fareINR.toLocaleString('en-IN')}</span>
          </div>
          <p><strong>${o.route}</strong> &middot; Dep ${o.depIST} &middot; ${o.gate} &middot; ${o.seatsLeft} seats left</p>
          <p>${o.note}</p>
        </div>
      `).join('');
    }
    const baseFare = Number(document.getElementById('calc-fare')?.value || 5400);
    const calcEl = document.getElementById('calc-output');
    if (calcEl) {
      const bank = Math.round(baseFare);
      const wallet = Math.round(baseFare * (carrierCode === 'SB' ? 1.1 : 1.05));
      calcEl.innerHTML = `
        <p><strong>Full Disruption Refund:</strong> &#8377;${bank.toLocaleString('en-IN')} (0 fee on cancelled flights)</p>
        <p><strong>Instant Wallet Credit:</strong> &#8377;${wallet.toLocaleString('en-IN')} (valid 12–18 months)</p>
        <p><strong>&gt;6h Delay Meal &amp; Hotel:</strong> Synthetic meal voucher at 2h+; hotel &amp; cab transfer on overnight disruption.</p>
      `;
    }
  }

  function renderBookings() {
    const bookings = indiaEngine.getBookings();
    const bpEl = document.getElementById('boarding-pass-slot');
    if (bpEl) {
      if (bookings.length) {
        renderBoardingPassCard(bpEl, bookings[0]);
      } else {
        const sample = indiaEngine.getFlightByNumber(selectedFlightNo) || indiaEngine.getFlights({ carrier: carrierCode })[0];
        if (sample) {
          renderBoardingPassCard(bpEl, {
            pnr: `${carrierCode}7K2P`,
            passengerName: 'Demo Passenger',
            flightNo: sample.flightNo,
            carrier: carrier.name,
            origin: sample.origin,
            destination: sample.destination,
            depIST: sample.depIST,
            terminal: sample.terminal,
            gate: sample.gate,
            seat: '12A',
            baggageKg: sample.baggageKg,
            assistance: 'WCHR Available',
            status: sample.status,
          });
        }
      }
    }
    const connEl = document.getElementById('connections-list');
    if (connEl) {
      const conns = indiaEngine.getFlights({ carrier: carrierCode }).slice(0, 4);
      connEl.innerHTML = conns.map((f) => `
        <div class="ed-subcard">
          <h3>${f.flightNo}: ${f.origin} &rarr; ${f.destination}</h3>
          <p>MCT: <strong>${f.mctMin} min</strong> &middot; Checked: <strong>${f.baggageKg} kg</strong> &middot; Cabin: <strong>${f.cabinKg} kg</strong></p>
          <p>Terminal ${f.terminal} &middot; ${f.belt} &middot; ${carrierCode === 'MR' ? 'Self-transfer advisory applies; cargo unavailable.' : 'Interline baggage tag continuity supported.'}</p>
        </div>
      `).join('');
    }
  }

  function renderAll() {
    renderKPIs();
    renderSchedule();
    renderMap();
    renderPolicies();
    renderBookings();
  }

  renderAll();
  indiaEngine.subscribe(renderAll);
  setInterval(renderKPIs, 1000);

  return {
    ready: Promise.resolve(),
    getInfo: () => ({ carrier, stats: indiaEngine.getNetworkStats(carrierCode), synthetic: true }),
  };
}
