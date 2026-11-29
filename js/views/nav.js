/**
 * Navigation bar (one button per screen, the current one highlighted), the category bar
 * shared by two screens, and the theme switch of the header.
 */
(function (Volley) {
  const { SCREENS, CATEGORIES } = Volley.config;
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
   * @brief Renders the row of category buttons, one pressed.
   *
   * @param current - rank of the category shown
   * @param action - data-action of each button
   * @param label - attributes naming the group (aria-label or aria-labelledby)
   * @returns HTML string
   */
  function categoryBar(current, action, label) {
    const buttons = CATEGORIES.map((category, rank) => el.button(
      {
        class: rank === current ? 'active' : '',
        'aria-pressed': String(rank === current),
        'data-action': action,
        'data-index': rank,
      },
      icon(category.icon),
      el.span(category.name),
    ));
    return el.div({ class: 'categorybar', role: 'group', ...label }, buttons);
  }

  /**
   * @brief Renders the light/dark switch of the header.
   *
   * @returns HTML string
   */
  function themeToggle() {
    const dark = Volley.theme.current() === 'dark';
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
  Volley.views.categoryBar = categoryBar;
  Volley.views.themeToggle = themeToggle;
})(window.Volley = window.Volley || {});
