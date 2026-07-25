/* ==============================================
   main.js — lightweight interactivity
   ============================================== */

// ── Navbar: shadow on scroll + hamburger toggle ──
const navbar    = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const navLinks  = document.querySelector('.nav-links');
const themeToggle = document.getElementById('theme-toggle');

const THEME_STORAGE_KEY = 'site-theme';
const THEME_MODES = ['auto', 'dark', 'light'];

function getStoredThemeMode() {
  const savedThemeMode = localStorage.getItem(THEME_STORAGE_KEY);

  if (THEME_MODES.includes(savedThemeMode)) {
    return savedThemeMode;
  }

  return 'auto';
}

function applyThemeMode(mode) {
  const themeMode = THEME_MODES.includes(mode) ? mode : 'auto';

  if (themeMode === 'auto') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', themeMode);
  }

  if (themeToggle) {
    const icon = themeToggle.querySelector('i');
    const labelElement = themeToggle.querySelector('.theme-label');

    if (icon) {
      if (themeMode === 'auto') {
        icon.className = 'fa-solid fa-circle-half-stroke';
      } else if (themeMode === 'dark') {
        icon.className = 'fa-solid fa-moon';
      } else {
        icon.className = 'fa-solid fa-sun';
      }
    }

    const label = themeMode[0].toUpperCase() + themeMode.slice(1);
    if (labelElement) {
      labelElement.textContent = label;
    }
    themeToggle.setAttribute('aria-label', `Theme mode: ${label}. Click to change.`);
    themeToggle.setAttribute('title', `Theme: ${label} (click to cycle)`);
  }
}

applyThemeMode(getStoredThemeMode());

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const currentMode = getStoredThemeMode();
    const currentIndex = THEME_MODES.indexOf(currentMode);
    const nextMode = THEME_MODES[(currentIndex + 1) % THEME_MODES.length];

    localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    applyThemeMode(nextMode);
  });

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (getStoredThemeMode() === 'auto') {
      applyThemeMode('auto');
    }
  });
}

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 20);
});

hamburger.addEventListener('click', () => {
  const open = hamburger.classList.toggle('open');
  navLinks.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', open);
});

// Close mobile menu when a link is tapped
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
    hamburger.setAttribute('aria-expanded', false);
  });
});

// ── Project cards: click anywhere to open repository ──
document.querySelectorAll('.project-card[data-repo-url]').forEach((card) => {
  const repoUrl = card.getAttribute('data-repo-url');

  if (!repoUrl) {
    return;
  }

  card.addEventListener('click', (event) => {
    // Preserve behavior for explicit links inside the card.
    if (event.target.closest('a, button')) {
      return;
    }

    window.open(repoUrl, '_blank', 'noopener,noreferrer');
  });

  card.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    window.open(repoUrl, '_blank', 'noopener,noreferrer');
  });
});

// ── Fade-in sections as they enter the viewport ──
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target); // animate once
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll('.section, .project-card').forEach(el => {
  el.classList.add('fade-in');
  observer.observe(el);
});

// ── Recent publications: render from generated Scholar JSON ──
const publicationList = document.getElementById('publication-list');
const publicationUpdated = document.getElementById('publication-updated');

function formatUpdatedAt(value) {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function formatAuthors(value) {
  if (!value) {
    return '';
  }

  const authors = String(value)
    .split(/\s+and\s+/i)
    .map((author) => author.trim())
    .filter(Boolean);

  if (authors.length === 0) {
    return '';
  }

  if (authors.length > 4) {
    return `${authors.slice(0, 3).join(', ')}, et al.`;
  }

  return authors.join(', ');
}

function getPublicationSortKey(publication) {
  const monthByName = {
    january: 1,
    february: 2,
    march: 3,
    april: 4,
    may: 5,
    june: 6,
    july: 7,
    august: 8,
    september: 9,
    october: 10,
    november: 11,
    december: 12,
  };

  const year = Number.parseInt(String(publication?.year ?? ''), 10);
  const monthValue = String(publication?.month ?? '').trim().toLowerCase();
  const month = monthByName[monthValue] ?? 0;

  return {
    year: Number.isNaN(year) ? 0 : year,
    month,
  };
}

async function loadRecentPublications() {
  if (!publicationList) {
    return;
  }

  try {
    const response = await fetch('data/publications.json', { cache: 'no-store' });

    if (!response.ok) {
      throw new Error('Failed to load publication data.');
    }

    const data = await response.json();
    const publications = Array.isArray(data.publications)
      ? data.publications
          .slice()
          .sort((a, b) => {
            const aKey = getPublicationSortKey(a);
            const bKey = getPublicationSortKey(b);

            if (aKey.year !== bKey.year) {
              return bKey.year - aKey.year;
            }

            return bKey.month - aKey.month;
          })
          .slice(0, 5)
      : [];
    const updatedText = formatUpdatedAt(data.updated_at);

    if (publicationUpdated) {
      publicationUpdated.textContent = updatedText ? `Last updated ${updatedText}.` : '';
    }

    if (publications.length === 0) {
      publicationList.innerHTML = `
        <li>
          Recent publications are available on
          <a href="https://scholar.google.com/citations?user=NVSRY8kAAAAJ&hl=en" target="_blank" rel="noopener noreferrer">Google Scholar</a>.
        </li>
      `;
      return;
    }

    if (publicationUpdated) {
      publicationUpdated.textContent = '';
    }

    publicationList.innerHTML = publications.map((publication) => {
      const safeTitle = publication.title || 'Untitled publication';
      const safeUrl = publication.url || 'https://scholar.google.com/citations?user=NVSRY8kAAAAJ&hl=en';
      const authors = formatAuthors(publication.authors);
      const publicationDate = [publication.month, publication.year].filter(Boolean).join(' ');
      const venueDate = [publication.venue, publicationDate].filter(Boolean).join(', ');
      const meta = [authors, venueDate].filter(Boolean).join(' | ');
      const metaLine = meta ? `<span class="publication-meta">${meta}</span>` : '';

      const citations = Number.parseInt(publication.citations, 10);
      const citationsText = Number.isFinite(citations) && citations > 0
        ? `${citations} citation${citations === 1 ? '' : 's'}`
        : '';
      const statsLine = citationsText ? `<span class="publication-stats">${citationsText}</span>` : '';

      const doi = publication.doi ? String(publication.doi).replace(/"/g, '&quot;') : '';
      const badge = doi
        ? `<div class="altmetric-embed" data-badge-popover="right" data-badge-type="donut" data-hide-no-mentions="true" data-doi="${doi}"></div>`
        : '';

      return `
        <li>
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeTitle}</a>
          ${metaLine}
          <div class="publication-badges">
            ${badge}
            ${statsLine}
          </div>
        </li>
      `;
    }).join('');

    if (typeof window._altmetric_embed_init === 'function') {
      window._altmetric_embed_init(publicationList);
    }
  } catch (error) {
    publicationList.innerHTML = `
      <li>
        Recent publications are available on
        <a href="https://scholar.google.com/citations?user=NVSRY8kAAAAJ&hl=en" target="_blank" rel="noopener noreferrer">Google Scholar</a>.
      </li>
    `;
  }
}

loadRecentPublications();
