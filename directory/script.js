import { indiaEngine } from './india_flight_engine.js';
import { renderIndiaMapWidget } from './india_map_widget.js';

const REGISTRY_URL = new URL('./sites-registry.json', import.meta.url).href;

export async function probeDirectory() {
  const regRes = await fetch(REGISTRY_URL, { cache: 'no-store' });
  if (!regRes.ok) throw new Error(`Registry load failed: ${regRes.status}`);
  const registry = await regRes.json();
  const checkedAt = new Date().toISOString();

  const results = await Promise.all(
    registry.sites.map(async (site) => {
      const manifestUrl = `${site.base_url.replace(/\/$/, '')}/agent-manifest.json`;
      try {
        const res = await fetch(manifestUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const manifest = await res.json();
        const net = manifest.networks?.[0] || {};
        const tools = manifest.actions?.agentTools || [];
        return {
          synthetic: true,
          source: registry.source,
          updated_at: checkedAt,
          verification_status: 'Confirmed',
          name: manifest.brand || site.name,
          network: net.name || site.network,
          manifest_version: `v${manifest.actions?.version ?? 1}`,
          capabilities: tools.length ? tools.join(', ') : (net.description || 'Front agent'),
          url: `${site.base_url.replace(/\/$/, '')}/`,
          last_checked: checkedAt,
          reachable: true,
        };
      } catch (err) {
        return {
          synthetic: true,
          source: registry.source,
          updated_at: checkedAt,
          verification_status: 'Unverified',
          name: site.name,
          network: site.network,
          manifest_version: '—',
          capabilities: 'Offline / Unavailable',
          url: `${site.base_url.replace(/\/$/, '')}/`,
          last_checked: checkedAt,
          reachable: false,
          error: err.message,
        };
      }
    })
  );

  return {
    synthetic: true,
    data_label: registry.data_label,
    source: registry.source,
    updated_at: checkedAt,
    last_updated: checkedAt.slice(0, 16).replace('T', ' '),
    verification_status: 'Confirmed',
    status: registry.status,
    networks: results,
  };
}

class DirectoryPage {
  constructor() {
    this.latest = null;
    this.selectedAirport = 'DEL';
    this.ready = this.init();
  }

  async init() {
    this.bindNav();
    this.bindControls();
    await this.refresh();
    this.renderCoverage();
    this.renderKPIs();
    indiaEngine.subscribe(() => {
      this.renderCoverage();
      this.renderKPIs();
    });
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
    const search = document.getElementById('dir-search');
    search?.addEventListener('input', () => this.renderRegistry(search.value));
    document.getElementById('refresh-btn')?.addEventListener('click', () => this.refresh());
    document.getElementById('live-toggle-btn')?.addEventListener('click', () => {
      indiaEngine.setLive(!indiaEngine.isLive());
      this.renderKPIs();
    });
  }

  async refresh() {
    this.latest = await probeDirectory();
    this.renderRegistry(document.getElementById('dir-search')?.value || '');
    this.renderKPIs();
    return this.latest;
  }

  async listNetworks() {
    return this.refresh();
  }

  renderKPIs() {
    const stats = indiaEngine.getNetworkStats();
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    if (this.latest) {
      const up = this.latest.networks.filter((n) => n.reachable).length;
      set('kpi-origins', String(this.latest.networks.length));
      set('kpi-reachable', `${up} / ${this.latest.networks.length}`);
    }
    set('kpi-active', String(stats.totalFlights));
    set('kpi-corridors', String(stats.activeCorridors));
    const now = new Date(Date.now() + 19800000);
    set('kpi-clock', `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')} IST`);
    const btn = document.getElementById('live-toggle-btn');
    if (btn) {
      btn.classList.toggle('is-live', stats.live);
      btn.innerHTML = `<span class="ed-live-sq"></span>${stats.live ? 'LIVE FEED' : 'PAUSED'}`;
    }
  }

  renderRegistry(query = '') {
    if (!this.latest) return;
    const meta = document.getElementById('meta-line');
    const up = this.latest.networks.filter((n) => n.reachable).length;
    if (meta) meta.textContent = `Last checked: ${this.latest.last_updated} UTC · Reachable: ${up}/${this.latest.networks.length}`;
    const q = query.trim().toLowerCase();
    const rows = this.latest.networks.filter((n) => !q || `${n.name} ${n.network} ${n.capabilities} ${n.url}`.toLowerCase().includes(q));
    const tbody = document.getElementById('dir-body');
    if (tbody) {
      tbody.innerHTML = rows.map((n) => `
        <tr>
          <td><span style="display:inline-block;width:6px;height:6px;background:${n.reachable ? '#2F63FF' : '#9A3412'};margin-right:8px;vertical-align:middle;"></span><strong>${n.name}</strong></td>
          <td><code>${n.network}</code></td>
          <td>${n.manifest_version}</td>
          <td>${n.capabilities}</td>
          <td><a href="${n.url}" target="_blank" rel="noopener">${n.url}</a></td>
          <td><span class="pill ${n.reachable ? 'pill-confirmed' : 'pill-unverified'}">${n.reachable ? 'ONLINE' : 'OFFLINE'}</span></td>
        </tr>
      `).join('');
    }
  }

  renderCoverage() {
    renderIndiaMapWidget(document.getElementById('dir-map-container'), {
      flights: indiaEngine.getFlights(),
      selectedAirport: this.selectedAirport,
      onSelectAirport: (iata) => {
        this.selectedAirport = iata;
        this.renderCoverage();
      },
    });
  }
}

export class App {
  static page = new DirectoryPage();
}
