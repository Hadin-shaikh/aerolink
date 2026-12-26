const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Exact measured bottom of main landing gear tires in aerolink_jet_studio.png (254/265)
const TIRE_BOTTOM_OFFSET = 0.4585;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function initSkylineCanvas() {
  const canvas = document.getElementById('jet-canvas');
  const track = document.getElementById('overview');
  const strip = document.getElementById('strip');
  const ourNetwork = document.getElementById('our-network');
  const speedEl = document.getElementById('speed-readout');
  const heroEl = document.getElementById('hero-intro');
  const secChat = document.getElementById('sec-chat');
  const secLand = document.getElementById('sec-landing');
  if (!canvas || !track) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;

  if (!reducedMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      smoothWheel: true,
    });
  }

  window.aeroScrollTo = (target) => {
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.0 });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' });
    } else if (typeof target === 'string') {
      document.querySelector(target)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  let jetImg;
  try {
    jetImg = await loadImage('./assets/aerolink_jet_studio.png');
  } catch (err) {
    console.warn('Studio jet PNG failed to load', err);
    return;
  }

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let A_px = 1.05 * vh;
  let B_px = 1.0 * vw;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stripW = strip ? strip.scrollWidth : vw * 1.4;
    const A = 1.05;
    const B = Math.max(0.7, (stripW - vw * 0.35) / Math.max(vw, 1));
    A_px = A * vh;
    B_px = B * vh;
    track.style.height = `${Math.round((1 + A + B) * vh)}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  const cards = Array.from(document.querySelectorAll('.service-card'));
  let lastNow = performance.now();
  let prevScrollY = 0;
  let smoothedSpeed = 0;
  let currentQ = 0;
  let time = 0;

  function draw(now) {
    const dt = clamp((now - lastNow) / 1000, 0.001, 0.05);
    lastNow = now;
    if (!reducedMotion) time += dt;

    if (lenis) lenis.raf(now);
    const scrollY = lenis ? lenis.animatedScroll : window.scrollY;

    // 1. Track progress: q (0..1 pullback), r (0..1 horizontal strip, overlapping seamlessly from q=0.72)
    const targetQ = clamp(scrollY / Math.max(A_px, 1), 0, 1);
    currentQ = reducedMotion ? targetQ : currentQ + (targetQ - currentQ) * (1 - Math.exp(-10 * dt));
    const stripStart = A_px * 0.72;
    const r = clamp((scrollY - stripStart) / Math.max(B_px, 1), 0, 1);

    // Fade & lift opening hero out promptly across q: 0 -> 0.22
    if (heroEl) {
      const heroVis = 1 - smoothstep(0.0, 0.22, currentQ);
      heroEl.style.opacity = heroVis.toFixed(3);
      heroEl.style.transform = `translate3d(0, ${(-(1 - heroVis) * 24).toFixed(1)}px, 0)`;
      heroEl.style.pointerEvents = heroVis > 0.1 ? 'auto' : 'none';
    }

    const isPortrait = vw < 768 || vw <= vh;
    const settledEdgePct = isPortrait ? 36.0 : 44.8;
    const edgePct = lerp(82.9, settledEdgePct, smoothstep(0, 0.85, currentQ));
    document.documentElement.style.setProperty('--band-y', `${edgePct.toFixed(2)}vh`);

    const bandOpacity = smoothstep(0.38, 0.72, currentQ);
    document.documentElement.style.setProperty('--band-opacity', bandOpacity.toFixed(3));
    document.documentElement.style.setProperty('--ph', currentQ >= 0.85 ? '1' : '0');

    // Horizontal strip & OUR NETWORK letters (start closer so secondary text arrives without dead frames)
    const stripW = strip ? strip.scrollWidth : vw * 1.4;
    if (strip) {
      const stripX = vw * 0.55 - r * (stripW - vw * 0.30);
      strip.style.transform = `translate3d(${stripX.toFixed(1)}px, 0, 0)`;
    }
    if (ourNetwork) {
      const lettersW = ourNetwork.offsetWidth || vw;
      const lettersX = vw - r * (lettersW + vw);
      ourNetwork.style.transform = `translate3d(${lettersX.toFixed(1)}px, 0, 0)`;
    }

    // Cobalt-to-white card text sweep (batch reads before writes)
    if (cards.length) {
      const lefts = cards.map((c) => c.getBoundingClientRect().left);
      cards.forEach((c, i) => {
        const s = clamp((0.98 - lefts[i] / Math.max(vw, 1)) / 0.3, -0.4, 1.6) * 100;
        c.style.setProperty('--s', `${s.toFixed(1)}%`);
      });
    }

    // Speed readout KM/H
    const instSpeed = Math.min(99, Math.round(Math.abs(scrollY - prevScrollY) / dt / 32));
    prevScrollY = scrollY;
    smoothedSpeed = lerp(smoothedSpeed, instSpeed, 0.18);
    if (speedEl) {
      const kmh = String(Math.min(99, Math.round(smoothedSpeed))).padStart(2, '0');
      speedEl.textContent = `${kmh} KM/H`;
      speedEl.classList.toggle('is-visible', currentQ >= 0.94 && scrollY < track.offsetHeight);
    }

    // 2. Real-Color Jet PNG Position (tires locked flush onto --band-y horizon)
    ctx.clearRect(0, 0, vw, vh);
    const chatRect = secChat ? secChat.getBoundingClientRect() : { top: vh * 2 };
    const landRect = secLand ? secLand.getBoundingClientRect() : { top: vh * 3 };
    const runwayEl = secLand?.querySelector('.landing-horizon');

    const aspect = jetImg.naturalHeight / jetImg.naturalWidth;
    const baseW = isPortrait ? vw * 0.88 : Math.min(vw * 0.68, 900);
    const pulledW = isPortrait ? vw * 0.68 : Math.min(vw * 0.48, 660);

    let jetW = lerp(baseW, pulledW, smoothstep(0, 0.92, currentQ));
    let jetH = jetW * aspect;
    let jx = lerp(vw * 0.56, vw * 0.40, smoothstep(0, 0.92, currentQ));
    let jy = (edgePct / 100) * vh - jetH * TIRE_BOTTOM_OFFSET;
    let angle = 0;

    // Behind frosted #sec-chat
    if (chatRect.top < vh) {
      const chatEnter = clamp(1 - chatRect.top / vh, 0, 1);
      const u = smoothstep(0, 1, chatEnter);
      const floatY = reducedMotion ? 0 : Math.sin(time * 1.4) * 8;
      jx = lerp(jx, vw * 0.50, u);
      jy = lerp(jy, vh * 0.48 + floatY, u);
      jetW = lerp(jetW, Math.min(vw * 0.64, 820), u);
      jetH = jetW * aspect;
      angle = lerp(0, -0.05, Math.sin(u * Math.PI));
    }

    // Touchdown cleanly & level onto the compact runway horizon above the footer
    if (landRect.top < vh && runwayEl) {
      const footerH = document.querySelector('.global-footer')?.offsetHeight || 300;
      const totalVisibleSpan = Math.min(vh, secLand.offsetHeight + footerH);
      const landEnter = clamp((vh - landRect.top) / Math.max(totalVisibleSpan * 0.85, 1), 0, 1);
      const u = smoothstep(0, 1, landEnter);
      const horizonY = runwayEl.getBoundingClientRect().top;
      jx = vw * 0.50;
      jy = lerp(vh * 0.48, horizonY - jetH * TIRE_BOTTOM_OFFSET, u);
      angle = u < 0.65 ? lerp(0, 0.04, Math.sin((u / 0.65) * Math.PI)) : 0;
    }

    ctx.save();
    ctx.translate(jx, jy);
    ctx.rotate(angle);
    ctx.drawImage(jetImg, -jetW * 0.5, -jetH * 0.5, jetW, jetH);
    ctx.restore();

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}
