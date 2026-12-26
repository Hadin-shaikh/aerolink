import { initSkylineCanvas } from './hub_canvas.js';

const PEERS = [
  { name: 'AeroLink Hub', port: 8080, url: 'http://localhost:8080', network: 'aerolink_hub' },
  { name: 'AirA (AeroVayu)', port: 8081, url: 'http://localhost:8081', network: 'air_a_desk' },
  { name: 'Airport & Weather Desk', port: 8082, url: 'http://localhost:8082', network: 'airport_desk' },
  { name: 'Aviation Directory', port: 8083, url: 'http://localhost:8083', network: 'aviation_directory' },
  { name: 'AirB (SkyBridge Air)', port: 8084, url: 'http://localhost:8084', network: 'air_b_desk' },
  { name: 'AirC (Meridian Regional)', port: 8085, url: 'http://localhost:8085', network: 'air_c_desk' },
];

const LEGAL_COPY = {
  terms: {
    title: 'Terms & Conditions',
    body: '<p>AeroLink is an educational Open Agentic Web demonstration showcasing multi-origin coordination across 6 independent local sites.</p><p>No real airline reservations, payments, tickets, or operational airport instructions are issued. Always confirm live travel details directly with your operating carrier and airport staff.</p>',
  },
  privacy: {
    title: 'Privacy, Consent & Key Isolation',
    body: '<p><strong>Partner Consent (P5):</strong> Every cross-origin query requires explicit visitor approval on a consent card (or one-session authorization via <em>Authorize All Desks</em>).</p><p><strong>Key Isolation (P6):</strong> Your BYOK API key (such as Groq <code>gsk_...</code>) is used solely to call your selected model router in browser runtime memory and is never sent to partner websites or committed to source files.</p>',
  },
  synthetic: {
    title: 'Synthetic Data Notice',
    body: '<p>All flight schedules (AL101, AL108, AL220, SB204, MR501, MR999), fares, seat counts, gate conflicts (Gate 12 vs 18), weather feeds, and diversions (BOM to DEL/JAI) are <strong>synthetic demonstration data</strong> marked with <code>synthetic: true</code>.</p>',
  },
  accessibility: {
    title: 'Accessibility',
    body: '<p>All navigation links, scenario buttons, modal dialogs, and assistant controls support full keyboard navigation (<code>Tab</code>, <code>Enter</code>, <code>Escape</code>) with visible focus rings and <code>prefers-reduced-motion: reduce</code> fallbacks.</p>',
  },
  contact: {
    title: 'Project & Contact',
    body: '<p>Built natively on the <a href="https://github.com/cognizant-ai-labs/agentic-web" target="_blank" rel="noopener">cognizant-ai-labs/agentic-web</a> runtime and Stage 1 conformance framework.</p><p>For live aviation emergencies or real passenger assistance, contact official airport or airline personnel directly.</p>',
  },
};

export class App {
  static page = new App();

  constructor() {
    this.ready = this.init();
  }

  async init() {
    this.bindNavigation();
    this.bindQuickPrompts();
    this.bindAuthorizeAll();
    this.bindLegalModals();
  }

  bindNavigation() {
    document.querySelectorAll('[data-scroll-to]').forEach((el) => {
      el.addEventListener('click', (e) => {
        const target = el.getAttribute('data-scroll-to');
        if (!target) return;
        e.preventDefault();
        const num = Number(target);
        if (window.aeroScrollTo) {
          window.aeroScrollTo(Number.isNaN(num) ? target : num);
        } else if (!Number.isNaN(num)) {
          window.scrollTo({ top: num, behavior: 'smooth' });
        } else {
          document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  bindQuickPrompts() {
    document.querySelectorAll('.prompt-btn[data-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.getAttribute('data-prompt') || '';
        const input = document.querySelector('#agent-app textarea, #agent-app input[type="text"], #ns-input');
        if (input) {
          input.value = prompt;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.focus();
        }
      });
    });
  }

  bindAuthorizeAll() {
    const btn = document.getElementById('authorize-all-btn');
    const footerBtn = document.getElementById('footer-authorize-btn');
    const activate = () => {
      window.__AERO_AUTO_APPROVE = true;
      if (btn) {
        btn.textContent = 'All Desks Authorized';
        btn.disabled = true;
      }
      if (footerBtn) {
        footerBtn.textContent = 'Session Authorized';
      }
    };
    btn?.addEventListener('click', activate);
    footerBtn?.addEventListener('click', () => {
      activate();
      window.aeroScrollTo?.('#sec-chat');
    });
  }

  bindLegalModals() {
    const dialog = document.getElementById('legal-dialog');
    const titleEl = document.getElementById('legal-dialog-title');
    const bodyEl = document.getElementById('legal-dialog-body');
    const closeBtn = document.getElementById('legal-dialog-close');
    if (!dialog || !titleEl || !bodyEl) return;

    document.querySelectorAll('[data-modal]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const key = trigger.getAttribute('data-modal');
        const info = LEGAL_COPY[key];
        if (!info) return;
        titleEl.textContent = info.title;
        bodyEl.innerHTML = info.body;
        dialog.showModal();
      });
    });

    closeBtn?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  getInfo() {
    return {
      synthetic: true,
      data_label: 'Synthetic Demo Data',
      source: 'aerolink_hub',
      updated_at: new Date().toISOString(),
      verification_status: 'Simulated',
      official_desk_notice: 'Synthetic demo only. Never share sensitive personal or payment details. For live travel, payments, hotel bookings, or urgent safety issues, contact official airport or airline staff directly.',
      partners: PEERS,
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initSkylineCanvas();
});
