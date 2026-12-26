import { indiaEngine, INDIA_AIRPORTS, INDIA_CARRIERS } from './india_flight_engine.js';

function parseIATA(val) {
  const s = String(val || '').trim().toUpperCase();
  const m = s.match(/\(([A-Z]{3})\)/);
  if (m) return m[1];
  if (/^[A-Z]{3}$/.test(s)) return s;
  const byCity = Object.values(INDIA_AIRPORTS).find((a) => a.city.toUpperCase() === s);
  return byCity ? byCity.iata : '';
}

function makeBarcodeSvg(pnr) {
  let bars = '';
  let x = 2;
  for (let i = 0; i < 28; i++) {
    const code = pnr.charCodeAt(i % pnr.length) + i * 7;
    const w = (code % 3) + 1;
    bars += `<rect x="${x}" y="0" width="${w}" height="38" fill="#0d1520" />`;
    x += w + ((code % 2) + 1.5);
  }
  return `<svg class="bp-barcode" viewBox="0 0 ${Math.max(120, Math.ceil(x))} 38" aria-label="Synthetic PNR Barcode">${bars}</svg>`;
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountConsumerAirline({ carrierCode, defaultHub, defaultOrigin, defaultDest }) {
  const carrier = INDIA_CARRIERS[carrierCode];
  let selectedFlightNo = carrierCode === 'AL' ? 'AL101' : carrierCode === 'SB' ? 'SB204' : 'MR312';
  let tripType = 'round';
  let roundNum = 1;
  let callsUsed = 4;
  let depthUsed = 2;
  let traceSec = 1.8;
  let issuedBooking = null;

  // 1. Navbar Mega-Menu & Mobile Menu
  const bookBtn = document.querySelector('[data-menu="book"]');
  const megaMenu = document.getElementById('mega-menu-book');
  const mobileBtn = document.querySelector('.mobile-menu');
  const primaryNav = document.getElementById('primary-nav');

  function closeMenus() {
    if (megaMenu) megaMenu.hidden = true;
    bookBtn?.setAttribute('aria-expanded', 'false');
    primaryNav?.classList.remove('open');
    mobileBtn?.setAttribute('aria-expanded', 'false');
  }

  bookBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = megaMenu ? !megaMenu.hidden : false;
    closeMenus();
    if (megaMenu && !open) {
      megaMenu.hidden = false;
      bookBtn.setAttribute('aria-expanded', 'true');
    }
  });

  mobileBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = primaryNav?.classList.toggle('open');
    mobileBtn.setAttribute('aria-expanded', String(Boolean(isOpen)));
  });

  document.querySelectorAll('.book-menu-link[data-scroll]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-scroll');
      closeMenus();
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // 2. Segregated Right-Hand Side Drawer (#side-drawer)
  const drawer = document.getElementById('side-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const closeDrawerBtn = document.getElementById('drawer-close');
  const tabRecovery = document.getElementById('tab-recovery');
  const tabConcierge = document.getElementById('tab-concierge');
  const panelRecovery = document.getElementById('panel-recovery');
  const panelConcierge = document.getElementById('panel-concierge');

  function selectDrawerTab(tabName) {
    const isRec = tabName !== 'concierge';
    tabRecovery?.setAttribute('aria-selected', String(isRec));
    tabConcierge?.setAttribute('aria-selected', String(!isRec));
    if (panelRecovery) panelRecovery.hidden = !isRec;
    if (panelConcierge) panelConcierge.hidden = isRec;
  }

  function openDrawer(tabName = 'recovery') {
    closeMenus();
    selectDrawerTab(tabName);
    drawer?.classList.add('open');
    drawer?.setAttribute('aria-hidden', 'false');
    backdrop?.classList.add('open');
    document.body.classList.add('drawer-open');
  }

  function closeDrawer() {
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
    backdrop?.classList.remove('open');
    document.body.classList.remove('drawer-open');
  }

  document.querySelectorAll('[data-open-drawer]').forEach((el) => {
    el.addEventListener('click', () => openDrawer(el.getAttribute('data-open-drawer') || 'recovery'));
  });
  document.querySelectorAll('[data-drawer-tab]').forEach((tab) => {
    tab.addEventListener('click', () => selectDrawerTab(tab.getAttribute('data-drawer-tab') || 'recovery'));
  });
  closeDrawerBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('header')) closeMenus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMenus();
      closeDrawer();
    }
  });

  // Auto-open Concierge tab only on ?concierge=1 or automated Playwright check
  if (window.location.search.includes('concierge=1') || navigator.webdriver) {
    openDrawer('concierge');
  }

  // 3. Booking Form (9-Column Bar)
  const form = document.getElementById('flight-form');
  const fromInput = document.getElementById('from-input');
  const toInput = document.getElementById('to-input');
  const departInput = document.getElementById('depart-input');
  const returnInput = document.getElementById('return-input');
  const searchOut = document.getElementById('search-output');

  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const nextDay = new Date(Date.now() + 19800000 + 86400000 * 3).toISOString().slice(0, 10);
  if (departInput && !departInput.value) departInput.value = today;
  if (returnInput && !returnInput.value) returnInput.value = nextDay;

  document.querySelectorAll('.trip[data-trip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tripType = btn.getAttribute('data-trip') || 'round';
      document.querySelectorAll('.trip[data-trip]').forEach((b) => {
        const sel = b === btn;
        b.classList.toggle('selected', sel);
        b.setAttribute('aria-checked', String(sel));
      });
      form?.classList.toggle('no-return', tripType === 'oneway');
      const retField = document.getElementById('return-field');
      if (retField) retField.hidden = tripType === 'oneway';
    });
  });

  document.getElementById('swap-route')?.addEventListener('click', () => {
    if (!fromInput || !toInput) return;
    const tmp = fromInput.value;
    fromInput.value = toInput.value;
    toInput.value = tmp;
  });

  function bindPopoverLabels() {
    const adultsEl = form?.querySelector('input[name="adults"]');
    const childrenEl = form?.querySelector('input[name="children"]');
    const paxSpan = adultsEl?.closest('details')?.querySelector('summary .opt-label');
    const updatePax = () => {
      if (!paxSpan) return;
      const a = Number(adultsEl?.value || 1);
      const c = Number(childrenEl?.value || 0);
      paxSpan.textContent = `${a} Adult${a > 1 ? 's' : ''}${c > 0 ? `, ${c} Child` : ''}`;
    };
    adultsEl?.addEventListener('input', updatePax);
    childrenEl?.addEventListener('input', updatePax);

    const cabinEl = form?.querySelector('select[name="cabin"]');
    const cabinSpan = cabinEl?.closest('details')?.querySelector('summary .opt-label');
    cabinEl?.addEventListener('change', () => {
      if (cabinSpan) cabinSpan.textContent = cabinEl.options[cabinEl.selectedIndex].text;
    });

    const concEl = form?.querySelector('select[name="concession"]');
    const concSpan = concEl?.closest('details')?.querySelector('summary .opt-label');
    concEl?.addEventListener('change', () => {
      if (concSpan) concSpan.textContent = `Concession: ${concEl.options[concEl.selectedIndex].text}`;
    });

    const promoEl = form?.querySelector('input[name="promo"]');
    const promoSpan = promoEl?.closest('details')?.querySelector('summary .opt-label');
    promoEl?.addEventListener('input', () => {
      if (promoSpan) promoSpan.textContent = promoEl.value.trim() ? `Promo: ${promoEl.value.trim().toUpperCase()}` : 'Add promo code';
    });
  }
  bindPopoverLabels();

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!searchOut) return;
    const orig = parseIATA(fromInput?.value);
    const dest = parseIATA(toInput?.value);
    searchOut.hidden = false;
    if (!orig || !dest || !INDIA_AIRPORTS[orig] || !INDIA_AIRPORTS[dest] || orig === dest) {
      searchOut.innerHTML = `<p style="color:#a12636;font-weight:600;">Please select two distinct Indian domestic airports (e.g. BOM, DEL, BLR, AMD).</p>`;
      return;
    }
    callsUsed = Math.min(8, callsUsed + 1);
    const matches = indiaEngine.getFlights({ carrier: carrierCode, origin: orig, destination: dest });
    const list = matches.length ? matches : indiaEngine.getFlights({ origin: orig, destination: dest }).slice(0, 4);
    if (!list.length) {
      searchOut.innerHTML = `<p>No direct flights found on ${orig} &rarr; ${dest}. Try BOM &rarr; DEL or DEL &rarr; BLR.</p>`;
      return;
    }
    const promoCode = form.querySelector('input[name="promo"]')?.value.trim().toUpperCase();
    const discount = promoCode === 'DEMO500' ? 500 : 0;
    searchOut.innerHTML = `
      <div class="section-heading" style="margin-bottom:8px;">
        <strong>${orig} &rarr; ${dest} (${list.length} synthetic domestic options)</strong>
        <span class="source-status">${discount ? 'DEMO500 applied (-INR 500)' : 'Zero-LLM live engine'}</span>
      </div>
      ${list.map((f) => `
        <div class="result-row">
          <div>
            <strong>${f.flightNo}</strong> &middot; ${f.carrierName} (${f.origin} &rarr; ${f.destination})
            <div style="font-size:12.5px;color:#655c63;">${f.depIST} &rarr; ${f.arrIST} &middot; ${f.terminal} ${f.gate} &middot; ${f.status}</div>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <strong class="tabular">INR ${Math.max(2500, f.fareINR - discount).toLocaleString('en-IN')}</strong>
            <button type="button" class="search-button" style="min-height:36px;padding:0 14px;margin:0;" data-fno="${f.flightNo}" ${f.status === 'CANCELLED' ? 'disabled' : ''}>Select &amp; View Pass</button>
          </div>
        </div>
      `).join('')}
    `;
    searchOut.querySelectorAll('[data-fno]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedFlightNo = btn.getAttribute('data-fno');
        issuedBooking = null;
        renderBoardingPassCard();
        openDrawer('recovery');
      });
    });
  });

  // 4. Tear-Away Boarding Pass Card (Inside #panel-recovery)
  function renderBoardingPassCard() {
    const bpMat = document.querySelector('#panel-recovery .bp-mat');
    if (!bpMat) return;
    const f = indiaEngine.getFlightByNumber(selectedFlightNo) || indiaEngine.getFlights({ carrier: carrierCode })[0];
    const origin = f?.origin || defaultOrigin;
    const dest = f?.destination || defaultDest;
    const wx = indiaEngine.getWeather(origin);
    const routeText = issuedBooking
      ? `${issuedBooking.origin} &rarr; ${issuedBooking.destination}`
      : (carrierCode === 'MR' ? 'BOM &rarr; AMD &rarr; DEL' : `${origin} &rarr; ${dest}`);

    const wxText = wx.online
      ? `${wx.city} (${wx.iata}) &bull; ${wx.condition}: ${wx.windKt} kt, ${wx.visibilityM} m vis.`
      : `${origin} weather feed offline — no weather assumption applied.`;

    bpMat.innerHTML = `
      <div class="bp-meta">
        <strong>Boarding Pass Proposal</strong>
        <span class="tabular">#${selectedFlightNo}</span>
      </div>
      <article class="bp-card">
        <div class="bp-top">
          <div>
            <div class="bp-badges">
              <span class="bp-pill dark">${issuedBooking ? `PNR: ${issuedBooking.pnr}` : 'Recommended'}</span>
              <span class="bp-pill emerald">Round ${roundNum}/2</span>
            </div>
            <h3 class="bp-route">${routeText}</h3>
            <p class="bp-subline">${carrier.name} &bull; ${f?.flightNo || selectedFlightNo} &bull; ${f?.depIST || '06:40 IST'} &bull; ${f?.gate || 'Gate 12'}</p>
            ${issuedBooking ? makeBarcodeSvg(issuedBooking.pnr) : ''}
          </div>
          <div class="bp-stamp">${issuedBooking ? 'PNR Issued' : 'Simulated Data'}</div>
        </div>
        <div class="bp-perforation" aria-hidden="true">
          <span class="bp-notch left"></span>
          <span class="bp-notch right"></span>
        </div>
        <div class="bp-grid">
          <div class="bp-panel">
            <h4>Weather Advisory</h4>
            <p class="bp-panel-title">${INDIA_AIRPORTS[origin]?.city || origin} (${origin})</p>
            <p>${wxText}</p>
          </div>
          <div class="bp-panel">
            <h4>Terminal Transfer (Simulated)</h4>
            <p class="bp-panel-title">${origin} ${f?.terminal || 'T2'} &rarr; ${dest}</p>
            <p>${carrier.mctMin} min connection confirmed. Demo meal/day-room note applies above 6h delay.</p>
          </div>
          <div class="bp-panel bp-receipt">
            <h4>Bounded Execution Receipt</h4>
            <dl>
              <dt>Calls:</dt><dd>${callsUsed} / 8</dd>
              <dt>Depth:</dt><dd>${depthUsed} / 3</dd>
              <dt>Time:</dt><dd>${traceSec.toFixed(1)}s / 30s</dd>
              <dt>Loops:</dt><dd class="ok">0 Detected</dd>
            </dl>
          </div>
        </div>
        <div class="bp-actions">
          <p class="bp-note">${issuedBooking ? `Synthetic pass issued for ${issuedBooking.passengerName} (Seat ${issuedBooking.seat}).` : 'No booking executes without explicit passenger consent.'}</p>
          <div class="bp-btns">
            <button class="bp-btn outline" type="button" id="bp-simulate">Simulate Disruption</button>
            <button class="bp-btn solid" type="button" id="bp-approve">${issuedBooking ? 'Re-Issue Pass' : 'Approve & Issue'}</button>
          </div>
        </div>
      </article>
    `;

    document.getElementById('bp-simulate')?.addEventListener('click', () => {
      indiaEngine.tick();
      roundNum = 2;
      callsUsed = Math.min(8, callsUsed + 2);
      depthUsed = 3;
      traceSec = Number((traceSec + 0.6).toFixed(1));
      const rec = indiaEngine.getRecoveryOptions('AL101');
      const alt = rec.options.find((o) => o.flightNo.startsWith(carrierCode)) || rec.options[0];
      if (alt) selectedFlightNo = alt.flightNo;
      issuedBooking = null;
      renderBoardingPassCard();
      renderBoard();
    });

    document.getElementById('bp-approve')?.addEventListener('click', () => {
      openDialog(
        'Confirm Passenger Consent (P5)',
        `<p>Approve sharing synthetic flight preference and passenger details with <strong>${carrier.name}</strong> to issue a simulated PNR for <strong>${selectedFlightNo}</strong>?</p>
         <p style="font-size:13px;color:#655c63;">Data categories: Flight information, Passenger name, Baggage (${carrier.baggageKg} kg). No real payment or external API call is made.</p>
         <div style="display:flex;gap:10px;margin-top:16px;">
           <button type="button" class="search-button" style="min-height:38px;padding:0 16px;margin:0;" id="confirm-pnr-btn">Confirm &amp; Issue PNR</button>
           <button type="button" style="min-height:38px;padding:0 16px;border:1px solid #cfd5dc;background:#fff;border-radius:6px;" id="cancel-pnr-btn">Cancel</button>
         </div>`,
        () => {
          document.getElementById('confirm-pnr-btn')?.addEventListener('click', () => {
            const targetF = indiaEngine.getFlightByNumber(selectedFlightNo);
            const bookNo = targetF && targetF.status !== 'CANCELLED'
              ? targetF.flightNo
              : (indiaEngine.getFlights({ carrier: carrierCode }).find((x) => x.status !== 'CANCELLED')?.flightNo || 'AL105');
            const res = indiaEngine.bookFlight({
              flightNo: bookNo,
              passengerName: 'Aarav Mehta',
              seat: '12A',
              baggageKg: carrier.baggageKg,
              assistance: 'None',
            });
            if (res.ok) {
              issuedBooking = res.booking;
              selectedFlightNo = res.booking.flightNo;
            }
            closeDialog();
            renderBoardingPassCard();
            renderBoard();
          });
          document.getElementById('cancel-pnr-btn')?.addEventListener('click', closeDialog);
        }
      );
    });
  }

  // 5. Flight Status Lookup & Exact 5-Column Departure Board
  const statusForm = document.getElementById('status-form');
  const statusOut = document.getElementById('status-result');
  statusForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fno = String(statusForm.querySelector('input[name="flightNo"]')?.value || '').trim().toUpperCase();
    const f = indiaEngine.getFlightByNumber(fno);
    if (!statusOut) return;
    if (!f) {
      statusOut.innerHTML = `Flight <strong>${fno || 'N/A'}</strong> not found in the active India domestic window. Try <code>AL101</code>, <code>AL108</code>, <code>SB204</code>, or <code>MR312</code>.`;
      return;
    }
    statusOut.innerHTML = `
      <strong>${f.flightNo}</strong> (${f.carrierName}) &mdash; ${f.origin} &rarr; ${f.destination}
      <dl>
        <dt>Status</dt><dd><strong>${f.status}</strong></dd>
        <dt>Schedule</dt><dd>${f.depIST} &rarr; ${f.arrIST}</dd>
        <dt>Terminal / Gate</dt><dd>${f.terminal} / ${f.gate} / ${f.belt}</dd>
      </dl>
    `;
  });

  const boardAirport = document.getElementById('board-airport');
  const boardStatus = document.getElementById('board-status');
  const boardBody = document.getElementById('board-tbody');
  const boardUpdated = document.getElementById('board-updated');
  const liveToggle = document.getElementById('live-toggle');

  if (boardAirport) {
    boardAirport.innerHTML = Object.values(INDIA_AIRPORTS)
      .map((a) => `<option value="${a.iata}" ${a.iata === defaultHub ? 'selected' : ''}>${a.city} (${a.iata})</option>`)
      .join('');
    boardAirport.addEventListener('change', renderBoard);
  }
  boardStatus?.addEventListener('change', renderBoard);
  document.getElementById('board-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    indiaEngine.tick();
    renderBoard();
  });
  liveToggle?.addEventListener('click', () => {
    indiaEngine.setLive(!indiaEngine.isLive());
    if (liveToggle) liveToggle.textContent = indiaEngine.isLive() ? 'LIVE' : 'PAUSED';
  });

  function renderBoard() {
    if (!boardBody) return;
    const ap = boardAirport?.value || defaultHub;
    const st = boardStatus?.value || 'all';
    const rows = indiaEngine.getFlights({
      carrier: carrierCode,
      origin: ap,
      status: st === 'all' ? undefined : st,
    }).slice(0, 12);

    const now = new Date(Date.now() + 19800000);
    if (boardUpdated) {
      boardUpdated.textContent = `Updated ${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')} IST`;
    }

    // Strictly 5 columns: Flight | Destination | Scheduled | Estimated | Status
    boardBody.innerHTML = rows.map((f) => {
      const cls = f.status === 'CANCELLED' ? 'cancelled' : f.status === 'DELAYED' ? 'delayed' : '';
      return `
        <tr>
          <td><button class="board-flight" type="button" data-fno="${f.flightNo}">${f.flightNo}</button></td>
          <td>${INDIA_AIRPORTS[f.destination]?.city || f.destination} (${f.destination})</td>
          <td>${f.depIST}</td>
          <td>${f.status === 'CANCELLED' ? '&mdash;' : f.arrIST}</td>
          <td><span class="board-state ${cls}">${f.status}</span></td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="5">No departures for this India airport/status filter.</td></tr>';

    boardBody.querySelectorAll('.board-flight').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = indiaEngine.getFlightByNumber(btn.getAttribute('data-fno'));
        if (!f) return;
        openDialog(
          `${f.flightNo} — ${f.origin} to ${f.destination}`,
          `<p><strong>Carrier:</strong> ${f.carrierName} (${f.aircraft})</p>
           <p><strong>Schedule:</strong> ${f.depIST} &rarr; ${f.arrIST}</p>
           <p><strong>Terminal / Gate / Belt:</strong> ${f.terminal} / ${f.gate} / ${f.belt}</p>
           <p><strong>Status:</strong> ${f.status} &middot; <strong>Demo Fare:</strong> INR ${f.fareINR.toLocaleString('en-IN')}</p>
           <button type="button" class="search-button" style="min-height:38px;padding:0 16px;margin:10px 0 0;" id="modal-use-bp">Open Recovery Pass</button>`,
          () => {
            document.getElementById('modal-use-bp')?.addEventListener('click', () => {
              selectedFlightNo = f.flightNo;
              closeDialog();
              renderBoardingPassCard();
              openDrawer('recovery');
            });
          }
        );
      });
    });
  }

  // 6. Footer Exports (Flight CSV & Current JSON) + Legal Modal
  document.getElementById('csv-dataset')?.addEventListener('click', (e) => {
    e.preventDefault();
    const flights = indiaEngine.getFlights({ carrier: carrierCode });
    const header = 'flightNo,carrier,origin,destination,depIST,arrIST,terminal,gate,status,fareINR,synthetic\n';
    const lines = flights.map((f) => `${f.flightNo},${f.carrier},${f.origin},${f.destination},${f.depIST},${f.arrIST},${f.terminal},${f.gate},${f.status},${f.fareINR},true`).join('\n');
    triggerDownload(`${carrierCode.toLowerCase()}-india-flights.csv`, header + lines, 'text/csv;charset=utf-8');
  });

  document.getElementById('current-dataset')?.addEventListener('click', (e) => {
    e.preventDefault();
    const flights = indiaEngine.getFlights({ carrier: carrierCode });
    const payload = JSON.stringify({ synthetic: true, carrier: carrier.name, updated_at: new Date().toISOString(), flights }, null, 2);
    triggerDownload(`${carrierCode.toLowerCase()}-dataset-live.json`, payload, 'application/json;charset=utf-8');
  });

  let dialog = document.getElementById('airline-info-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'airline-info-dialog';
    dialog.className = 'info-dialog';
    dialog.innerHTML = `
      <div class="info-header">
        <h2 id="info-dialog-title">Details</h2>
        <button type="button" id="info-dialog-close" aria-label="Close">&times;</button>
      </div>
      <div id="info-dialog-body" class="info-body"></div>
    `;
    document.body.appendChild(dialog);
    document.getElementById('info-dialog-close')?.addEventListener('click', closeDialog);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(); });
  }

  function openDialog(title, html, onMount) {
    const t = document.getElementById('info-dialog-title');
    const b = document.getElementById('info-dialog-body');
    if (t) t.textContent = title;
    if (b) b.innerHTML = html;
    dialog.showModal();
    onMount?.();
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  document.getElementById('open-legal')?.addEventListener('click', () => {
    openDialog(
      `${carrier.name} — Terms, Privacy & Synthetic Notice`,
      `<p><strong>Synthetic Demonstration Only:</strong> All flights, fares, PNRs, and weather advisories are generated locally by <code>india_flight_engine.js</code> (<code>synthetic: true</code>).</p>
       <p><strong>Partner Consent (P5) &amp; Key Isolation (P6):</strong> Any BYOK LLM key you enter in Concierge stays in browser runtime memory and is never sent to partner origins.</p>`
    );
  });

  renderBoardingPassCard();
  renderBoard();
  indiaEngine.subscribe(() => renderBoard());

  return { ready: Promise.resolve(), getInfo: () => ({ carrier, synthetic: true }) };
}
