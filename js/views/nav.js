/**
 * Navigation bar: one button per screen, the current one highlighted.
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

  Volley.views = Volley.views || {};
  Volley.views.nav = nav;
})(window.Volley = window.Volley || {});
