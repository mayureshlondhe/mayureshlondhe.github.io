// The head script applies the saved theme before the first paint.
function setupTheme() {
  const button = document.querySelector('.theme');
  const root = document.documentElement;

  function refresh() {
    const dark = root.classList.contains('dark');
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#10141d' : '#ffffff';
  }

  button.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    root.dataset.theme = dark ? 'dark' : 'light';
    refresh();
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {
      // The selection still works for the current visit.
    }
  });

  const system = window.matchMedia('(prefers-color-scheme: dark)');
  system.addEventListener('change', () => {
    if (root.dataset.theme) return;
    root.classList.toggle('dark', system.matches);
    refresh();
  });

  refresh();
  button.hidden = false;
}

// Without JavaScript the links jump to sections on a single page.
function setupTabs() {
  const strip = document.querySelector('.tabs');
  const tabs = Array.from(strip.querySelectorAll('a'));
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  const homeTitle = document.title;
  const name = document.getElementById('name').textContent;
  let displayedHash;

  function display(index) {
    displayedHash = location.hash;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    document.title = index === 0 ? homeTitle : tabs[index].textContent + ' — ' + name;
  }

  function activate(index) {
    const { hash } = tabs[index];
    if (location.hash !== hash) {
      try {
        // Keep a separate reading position for each visit to a tab.
        history.replaceState({ ...history.state, scrollY: window.scrollY }, '');
        history.pushState(null, '', hash);
      } catch {
        location.hash = hash;
      }
    }
    display(index);
    window.scrollTo(0, 0);
    tabs[index].focus({ preventScroll: true });
  }

  // Keep old bookmarks and direct links to items inside a section working.
  const aliases = new Map([
    ['about', 'home'],
    ['tab-about', 'tab-home'],
    ['work', 'publications'],
  ]);

  function followLink() {
    const id = location.hash.slice(1);
    const target = document.getElementById(aliases.get(id) || id);
    const panel = target?.closest('.panel');
    const index = panel ? panels.indexOf(panel) : tabs.indexOf(target);
    const active = Math.max(0, index);
    const hadTabFocus = tabs.includes(document.activeElement);

    display(active);
    if (hadTabFocus) tabs[active].focus({ preventScroll: true });
    const savedY = history.state?.scrollY;
    if (Number.isFinite(savedY)) {
      window.scrollTo(0, savedY);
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

    const count = tabs.length;
    const keys = new Map([
      ['ArrowLeft', (index + count - 1) % count],
      ['ArrowRight', (index + 1) % count],
      ['Home', 0],
      ['End', count - 1],
      [' ', index],
    ]);
    tab.addEventListener('keydown', event => {
      if (modified(event) || !keys.has(event.key)) return;
      event.preventDefault();
      activate(keys.get(event.key));
    });
  });

  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo(0, 0);
    panels.find(panel => !panel.hidden).focus({ preventScroll: true });
  });

  followLink();
  // Reveal the panel before native scroll restoration. A hash change may follow.
  window.addEventListener('popstate', followLink);
  window.addEventListener('hashchange', () => {
    if (location.hash !== displayedHash) followLink();
  });
}

// The HTML stays readable without JavaScript and omits the literal address.
function setupEmail() {
  const email = document.querySelector('.email');
  email.textContent = email.textContent.replace(' [at] ', '@').replaceAll(' [dot] ', '.');
}

setupEmail();
setupTabs();
setupTheme();
