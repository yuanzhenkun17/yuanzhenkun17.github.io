(() => {
  const menuButton = document.querySelector('[data-menu-toggle]');
  const navigation = document.querySelector('[data-navigation]');
  const header = document.querySelector('[data-header]');

  if (menuButton && navigation && header) {
    const mobile = matchMedia('(max-width: 700px)');
    const setOpen = (open) => {
      menuButton.setAttribute('aria-expanded', String(open));
      navigation.toggleAttribute('data-open', open);
    };
    menuButton.addEventListener('click', () => {
      setOpen(menuButton.getAttribute('aria-expanded') !== 'true');
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        menuButton.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (!header.contains(event.target)) setOpen(false);
    });
    mobile.addEventListener('change', () => setOpen(false));
    header.setAttribute('data-menu-ready', '');
  }

  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll('.prose .table-scroll, .prose > table, .prose pre').forEach((element) => {
    element.setAttribute('tabindex', '0');
    if (element.tagName !== 'TABLE') element.setAttribute('role', 'region');
    element.setAttribute('aria-label', element.tagName === 'PRE' ? '代码，可横向滚动' : '表格，可横向滚动');
  });
})();
