/**
 * Address: the screen, the statistics category and the chosen match live in the URL
 * fragment, so Back, reload and a shared link show the same screen. Only ids and ranks
 * are written, never a name.
 */
(function (Volley) {
  const { SCREENS, CATEGORIES } = Volley.config;

  /**
   * @brief Writes the fragment of the screen shown.
   *
   * Example: stats screen, category 2, match m2 -> "#stats?category=2&match=m2"
   *
   * @param state - application state; defaults (category 0, all matches) are left out
   * @returns fragment starting with "#"
   */
  function encode(state) {
    const params = new URLSearchParams();
    if (state.page === 'stats') {
      if (state.statCategory !== 0)
        params.set('category', state.statCategory);
      if (state.selected !== 'all')
        params.set('match', state.selected);
    }
    const query = params.toString();
    return `#${state.page}${query ? `?${query}` : ''}`;
  }

  /**
   * @brief Reads a fragment, falling back to a valid choice for anything unknown.
   *
   * @param fragment - location.hash, empty or edited by hand
   * @param db - stored data, whose matches say which match ids exist
   * @returns the state keys the fragment decides: page, plus statCategory and selected
   *   for the statistics screen only
   */
  function decode(fragment, db) {
    const [name, query = ''] = fragment.replace(/^#/, '').split('?');
    const page = SCREENS.some((screen) => screen.id === name) ? name : 'live';
    if (page !== 'stats')
      return { page };
    const params = new URLSearchParams(query);
    const category = Number(params.get('category'));
    const match = params.get('match');
    return {
      page,
      statCategory: CATEGORIES[category] ? category : 0,
      selected: db.matches.some((candidate) => candidate.id === match) ? match : 'all',
    };
  }

  /**
   * @brief Makes the address match the state, without adding a second identical entry.
   *
   * @param state - application state
   * @param replace - true to overwrite the current entry (start-up, restored entry)
   */
  function sync(state, replace) {
    const target = new URL(encode(state), window.location.href);
    if (target.href === window.location.href)
      return;
    window.history[replace ? 'replaceState' : 'pushState'](null, '', target.href);
  }

  Volley.router = { encode, decode, sync };
})(window.Volley = window.Volley || {});
