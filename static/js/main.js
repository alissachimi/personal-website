// ─── AOS INIT ────────────────────────────────────────────
AOS.init({ duration: 600, once: true, offset: 60 });

// ─── YEAR ────────────────────────────────────────────────
document.getElementById('year').textContent = new Date().getFullYear();

// ─── SECTION NAVIGATION ──────────────────────────────────
const sections = document.querySelectorAll('.section');
const navLinks  = document.querySelectorAll('.nav-link');

function showSection(id) {
  sections.forEach(s => {
    s.classList.remove('section--active');
    if (s.id === id) {
      s.classList.add('section--active');
      // Re-trigger AOS for newly visible items
      setTimeout(() => AOS.refresh(), 50);
    }
  });

  navLinks.forEach(l => {
    l.classList.toggle('active', l.dataset.section === id);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  // close mobile menu if open
  document.getElementById('navLinks').classList.remove('open');
}

navLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    showSection(link.dataset.section);
  });
});

// ─── BURGER MENU ──────────────────────────────────────────
const burger    = document.getElementById('burger');
const navMenu   = document.getElementById('navLinks');

burger.addEventListener('click', () => {
  navMenu.classList.toggle('open');
});

// ─── NAVBAR SCROLL SHRINK ─────────────────────────────────
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 30);
});

// ─── INIT ─────────────────────────────────────────────────
showSection('hero');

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
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * ease).toLocaleString();
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

fetchExtensionStats();
setInterval(fetchExtensionStats, 60_000);