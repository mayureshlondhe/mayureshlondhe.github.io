// The small script in the document head sets the theme before the first paint.
function setupTheme() {
  const root = document.documentElement;
  const button = document.querySelector('.theme');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const system = window.matchMedia('(prefers-color-scheme: dark)');

  function refreshTheme() {
    const dark = root.classList.contains('dark');
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeColor.content = getComputedStyle(root).getPropertyValue('--paper').trim();
  }

  system.addEventListener('change', () => {
    if (root.dataset.theme) return;
    root.classList.toggle('dark', system.matches);
    refreshTheme();
  });

  button.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    root.dataset.theme = dark ? 'dark' : 'light';
    refreshTheme();
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {
      // The selected theme still works for this visit.
    }
  });

  refreshTheme();
  button.hidden = false;
}

// The navigation starts as ordinary anchor links so all sections work without JavaScript.
function setupTabs() {
  const strip = document.querySelector('.tabs');
  const tabs = Array.from(strip.querySelectorAll('a'));
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  const homeTitle = document.title;
  const count = tabs.length;
  let displayedHash;

  function show(index) {
    displayedHash = location.hash;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    document.title = index === 0 ? homeTitle : `${tabs[index].textContent} — ${homeTitle}`;
  }

  function activate(index) {
    const { hash } = tabs[index];
    if (location.hash !== hash) {
      try {
        // Save the reading position for this visit, even if a tab is visited more than once.
        history.replaceState({ ...history.state, scrollY: window.scrollY }, '');
        history.pushState(null, '', hash);
      } catch {
        location.hash = hash;
      }
    }
    show(index);
    window.scrollTo(0, 0);
    tabs[index].focus({ preventScroll: true });
  }

  function followLink() {
    // The old #work link opens Publications. Unrecognized bookmarks open Home.
    const id = location.hash.slice(1);
    const target = document.getElementById(id === 'work' ? 'publications' : id);
    const panel = target?.closest('.panel');
    const index = Math.max(0, panel ? panels.indexOf(panel) : tabs.indexOf(target));
    const hadTabFocus = tabs.includes(document.activeElement);

    show(index);
    if (hadTabFocus) tabs[index].focus({ preventScroll: true });

    const savedY = history.state?.scrollY;
    if (Number.isFinite(savedY)) {
      // A bookmarked section can receive a native jump after popstate.
      requestAnimationFrame(() => {
        if (!panels[index].hidden) window.scrollTo(0, savedY);
      });
    } else if (panel && target !== panel) {
      target.scrollIntoView({ block: 'nearest' });
    } else {
      window.scrollTo(0, 0);
    }
  }

  function modified(event) {
    return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  }

  strip.setAttribute('role', 'tablist');
  strip.setAttribute('aria-label', 'Profile sections');
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;

    tab.addEventListener('click', event => {
      if (modified(event)) return;
      event.preventDefault();
      activate(index);
    });

    const shortcuts = {
      ArrowLeft: (index + count - 1) % count,
      ArrowRight: (index + 1) % count,
      Home: 0,
      End: count - 1,
      ' ': index,
    };
    tab.addEventListener('keydown', event => {
      const destination = shortcuts[event.key];
      if (modified(event) || !Number.isInteger(destination)) return;
      event.preventDefault();
      activate(destination);
    });
  });

  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo(0, 0);
    panels.find(panel => !panel.hidden).focus({ preventScroll: true });
  });

  followLink();
  // Back and Forward can fire both events for one navigation.
  window.addEventListener('popstate', followLink);
  window.addEventListener('hashchange', () => {
    if (location.hash !== displayedHash) followLink();
  });
}

function setupFigure() {
  const details = document.querySelector('.julia details');
  const note = details.querySelector('.figure-note');
  details.addEventListener('toggle', () => {
    if (details.open) note.scrollIntoView({ block: 'nearest' });
  });
}

// Keep a readable, non-clickable fallback in the HTML.
function setupEmail() {
  const email = document.querySelector('.email');
  email.textContent = email.textContent.replace(' [at] ', '@').replaceAll(' [dot] ', '.');
}

setupTabs();
setupTheme();
setupFigure();
setupEmail();
