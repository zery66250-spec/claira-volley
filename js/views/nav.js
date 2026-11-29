/**
 * Navigation bar (one button per screen, the current one highlighted) and the theme switch
 * of the header.
 */
(function (Volley) {
  const { SCREENS } = Volley.config;
  const { el } = Volley.util;
  const { icon } = Volley.icons;

  /**
   * @brief Renders the navigation bar content.
   *
   * @param state - application state
   * @returns HTML string
   */
  function nav(state) {
    return SCREENS.map((screen) => el.button(
      {
        class: screen.id === state.page ? 'active' : '',
        'aria-current': screen.id === state.page ? 'page' : false,
        'data-action': 'go',
        'data-id': screen.id,
      },
      icon(screen.id),
      el.span(screen.label),
    )).join('');
  }

  /**
   * @brief Renders the light/dark switch of the header.
   *
   * @returns HTML string
   */
  function themeToggle() {
    const dark = Volley.theme.read() === 'dark';
    return el.button(
      {
        class: 'themetoggle',
        role: 'switch',
        'aria-checked': String(dark),
        'aria-label': 'Thème sombre',
        'data-action': 'toggleTheme',
      },
      el.span({ class: 'themethumb', 'aria-hidden': 'true' }),
      el.span({ class: 'themetrack' }, icon('sun'), icon('moon')),
    );
  }

  Volley.views = Volley.views || {};
  Volley.views.nav = nav;
  Volley.views.themeToggle = themeToggle;
})(window.Volley = window.Volley || {});
