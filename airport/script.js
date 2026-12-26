import { indiaEngine, INDIA_AIRPORTS } from './india_flight_engine.js';
import { renderIndiaMapWidget } from './india_map_widget.js';

function statusPillClass(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('cancel') || s.includes('conflict')) return 'pill-cancelled';
  if (s.includes('delay') || s.includes('divert')) return 'pill-delayed';
  if (s.includes('confirm') || s.includes('resolv') || s.includes('in air')) return 'pill-confirmed';
  return 'pill-provider';
}

export class App {
  static page = new App();

  constructor() {
    this.selectedAirport = 'BOM';
    this.boardDir = 'ALL';
    this.ready = new Promise((resolve) => {
      const start = () => {
        this.init();
        resolve(this);
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
      else start();
    });
  }

  init() {
    this.bindNav();
    this.bindControls();
    this.renderAll();
    indiaEngine.subscribe(() => this.renderAll());
    setInterval(() => this.renderKPIs(), 1000);
  }

  bindNav() {
    const navBtns = Array.from(document.querySelectorAll('.ed-nav-btn'));
    const views = Array.from(document.querySelectorAll('.ed-view'));
    navBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('aria-controls');
        navBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        views.forEach((v) => v.classList.toggle('is-active', v.id === target));
        document.querySelector('.ed-sidebar')?.classList.remove('is-open');
      });
    });
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      document.querySelector('.ed-sidebar')?.classList.toggle('is-open');
    });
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
  }

  bindControls() {
    const apOptions = Object.values(INDIA_AIRPORTS)
      .map((a) => `<option value="${a.iata}" ${a.iata === 'BOM' ? 'selected' : ''}>${a.iata} — ${a.city}</option>`)
      .join('');
    const boardSel = document.getElementById('board-airport');
    const wxSel = document.getElementById('wx-airport');
    if (boardSel) {
      boardSel.innerHTML = apOptions;
      boardSel.addEventListener('change', () => {
        this.selectedAirport = boardSel.value;
        if (wxSel) wxSel.value = this.selectedAirport;
        this.renderAll();
      });
    }
    if (wxSel) {
      wxSel.innerHTML = apOptions;
      wxSel.addEventListener('change', () => {
        this.selectedAirport = wxSel.value;
        if (boardSel) boardSel.value = this.selectedAirport;
        this.renderAll();
      });
    }
    const dirSel = document.getElementById('board-dir');
    dirSel?.addEventListener('change', () => {
      this.boardDir = dirSel.value;
      this.renderBoard();
    });

    document.getElementById('live-toggle-btn')?.addEventListener('click', () => {
      indiaEngine.setLive(!indiaEngine.isLive());
      this.renderKPIs();
    });

    document.getElementById('wx-toggle-btn')?.addEventListener('click', () => {
      indiaEngine.setWeatherOnline(!indiaEngine.weatherOnline);
      this.renderWeather();
      this.renderKPIs();
    });

    document.getElementById('resolve-conflict-btn')?.addEventListener('click', () => {
      indiaEngine.resolveGateConflict('BOM-G12-G18', 'Gate 18');
      this.renderConflicts();
      this.renderKPIs();
    });
  }

  renderKPIs() {
    const stats = indiaEngine.getNetworkStats();
    const conflicts = indiaEngine.getGateConflicts('BOM').filter((c) => c.status === 'CONFLICT').length;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('kpi-active', String(stats.totalFlights));
    set('kpi-airport', this.selectedAirport);
    set('kpi-conflicts', String(conflicts));
    set('kpi-wx-status', indiaEngine.weatherOnline ? 'ONLINE' : 'OFFLINE');
    const now = new Date(Date.now() + 19800000);
    set('kpi-clock', `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')} IST`);
    const btn = document.getElementById('live-toggle-btn');
    if (btn) {
      btn.classList.toggle('is-live', stats.live);
      btn.innerHTML = `<span class="ed-live-sq"></span>${stats.live ? 'LIVE FEED' : 'PAUSED'}`;
    }
  }

  renderBoard() {
    const board = indiaEngine.getAirportBoard(this.selectedAirport, this.boardDir);
    renderIndiaMapWidget(document.getElementById('airport-map-container'), {
      flights: board,
      selectedAirport: this.selectedAirport,
      onSelectAirport: (iata) => {
        this.selectedAirport = iata;
        const bSel = document.getElementById('board-airport');
        if (bSel) bSel.value = iata;
        this.renderAll();
      },
    });

    const tbody = document.getElementById('board-body');
    if (tbody) {
      tbody.innerHTML = board.slice(0, 24).map((f) => `
        <tr>
          <td><strong>${f.flightNo}</strong></td>
          <td>${f.carrierName}</td>
          <td>${f.origin} &rarr; ${f.destination}</td>
          <td>${f.depIST}</td>
          <td>${f.arrIST}</td>
          <td>${f.gate} / ${f.belt}</td>
          <td><span class="pill ${statusPillClass(f.status)}">${f.status}</span></td>
        </tr>
      `).join('') || '<tr><td colspan="7">No flights for this airport filter.</td></tr>';
    }
  }

  renderConflicts() {
    const conflicts = indiaEngine.getGateConflicts('BOM');
    const cEl = document.getElementById('conflict-cards');
    const tEl = document.getElementById('conflict-timeline');
    if (!conflicts.length || !cEl || !tEl) return;
    const gc = conflicts[0];
    cEl.innerHTML = `
      <div class="ed-subcard">
        <h3>Airline Gate Copy (${gc.flightNo})</h3>
        <p style="font-size:20px;font-weight:700;">${gc.airlineGate}</p>
        <p>Updated: ${gc.airlineUpdated} &middot; Source: AirA Desk</p>
        <span class="pill ${gc.status === 'RESOLVED' ? 'pill-confirmed' : 'pill-conflict'}">${gc.status}</span>
      </div>
      <div class="ed-subcard">
        <h3>BOM Airport Operations (${gc.flightNo})</h3>
        <p style="font-size:20px;font-weight:700;color:var(--cobalt);">${gc.airportGate}</p>
        <p>Updated: ${gc.airportUpdated} &middot; Turnaround window: ${gc.turnaroundMinLeft}m</p>
        <span class="pill pill-provider">${gc.resolvedGate ? `Confirmed: ${gc.resolvedGate}` : 'Airport Ops Authoritative'}</span>
      </div>
    `;
    tEl.innerHTML = `
      <div class="ct-row">
        <span>GATE 12</span>
        <div class="ct-bar-wrap"><div class="ct-bar" style="left:12%;width:44%;">AL105 / AL108 Overlap</div></div>
      </div>
      <div class="ct-row">
        <span>GATE 18</span>
        <div class="ct-bar-wrap"><div class="ct-bar conflict" style="left:36%;width:42%;">${gc.resolvedGate ? 'AL108 Confirmed Gate 18' : 'Airport Assigned Gate 18'}</div></div>
      </div>
    `;
  }

  renderWeather() {
    const wx = indiaEngine.getWeather(this.selectedAirport);
    const panel = document.getElementById('wx-panel');
    const gauges = document.getElementById('wx-gauges');
    if (!panel || !gauges) return;

    if (!wx.online) {
      panel.innerHTML = `<div class="ed-subcard" style="border-color:#FDBA74;background:#FFF7ED;"><h3>Weather Feed OFFLINE (${wx.iata})</h3><p>${wx.error}</p></div>`;
      gauges.innerHTML = '';
      return;
    }

    panel.innerHTML = `
      <div class="ed-subcard">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3>${wx.iata} &mdash; ${wx.city} (${wx.condition})</h3>
          <span class="pill pill-confirmed">ONLINE</span>
        </div>
        <p style="font-family:'JetBrains Mono',monospace;">METAR: ${wx.metar}</p>
        <p>${wx.diversionAdvisory}</p>
      </div>
    `;

    const windPct = Math.min(100, Math.round((wx.windKt / 35) * 100));
    const visPct = Math.min(100, Math.round((wx.visibilityM / 9000) * 100));
    const rainPct = Math.min(100, Math.round((wx.rainMmHr / 30) * 100));

    gauges.innerHTML = `
      <div class="wx-gauge">
        <span class="ed-kpi-k">Wind Speed &amp; Vector</span>
        <strong style="font-size:20px;">${wx.windKt} kt @ ${wx.windDirDeg}&deg;</strong>
        <div class="wx-bar"><div class="wx-bar-fill" style="width:${windPct}%"></div></div>
      </div>
      <div class="wx-gauge">
        <span class="ed-kpi-k">Visibility</span>
        <strong style="font-size:20px;">${wx.visibilityM} m</strong>
        <div class="wx-bar"><div class="wx-bar-fill" style="width:${visPct}%"></div></div>
      </div>
      <div class="wx-gauge">
        <span class="ed-kpi-k">Rainfall Rate</span>
        <strong style="font-size:20px;">${wx.rainMmHr} mm/hr</strong>
        <div class="wx-bar"><div class="wx-bar-fill" style="width:${rainPct}%"></div></div>
      </div>
      <div class="wx-gauge">
        <span class="ed-kpi-k">Ceiling / QNH</span>
        <strong style="font-size:20px;">${wx.ceilingFt} ft / ${wx.pressureHpa} hPa</strong>
        <div class="wx-bar"><div class="wx-bar-fill" style="width:72%"></div></div>
      </div>
    `;
  }

  renderAll() {
    this.renderKPIs();
    this.renderBoard();
    this.renderConflicts();
    this.renderWeather();
  }
}
