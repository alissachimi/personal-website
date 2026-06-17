// ─── AOS ─────────────────────────────────────────────────
AOS.init({ duration: 600, once: false, offset: 40 });

// ─── YEAR ─────────────────────────────────────────────────
document.getElementById('year').textContent = new Date().getFullYear();

// ─── TABS ─────────────────────────────────────────────────
const tabs   = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');

function showTab(id) {
  tabs.forEach(t => t.classList.toggle('tab--active', t.dataset.tab === id));
  panels.forEach(p => {
    const active = p.id === 'tab-' + id;
    p.classList.toggle('panel--active', active);
    if (active) setTimeout(() => AOS.refresh(), 50);
  });
}

tabs.forEach(tab => {
  tab.addEventListener('click', () => showTab(tab.dataset.tab));
});

// default
showTab('projects');

// ─── LIVE EXTENSION STATS ─────────────────────────────────
async function fetchExtensionStats() {
  try {
    const res  = await fetch('/api/extension-stats');
    const data = await res.json();
    const usersEl  = document.getElementById('ext-users');
    const ratingEl = document.getElementById('ext-rating');
    const pulseEl  = document.getElementById('ext-pulse');
    if (usersEl && data.users != null) {
      const target  = parseInt(data.users, 10);
      const current = parseInt(usersEl.textContent.replace(/\D/g, '')) || 0;
      if (target !== current) animateCount(usersEl, current, target, 800);
    }
    if (ratingEl && data.rating != null) {
      ratingEl.textContent = parseFloat(data.rating).toFixed(1);
    }
    if (pulseEl) pulseEl.title = 'Live · updated just now';
  } catch (err) {
    console.warn('Could not fetch extension stats:', err);
  }
}

function animateCount(el, from, to, duration) {
  const start = performance.now();
  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * ease).toLocaleString();
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

fetchExtensionStats();
setInterval(fetchExtensionStats, 60_000);