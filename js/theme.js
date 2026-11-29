/**
 * Theme: the page follows the device unless a choice was made in the Team screen. The
 * choice has its own storage key, apart from the match data and the backups.
 */
(function (Volley) {
  const KEY = 'claira-volley-theme';
  const THEMES = [
    { id: 'auto', label: 'Automatique' },
    { id: 'light', label: 'Clair' },
    { id: 'dark', label: 'Sombre' },
  ];
  const BAR_COLOR = { light: '#0b1d36', dark: '#040b18' };
  const system = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  /**
   * @brief Reads the stored choice.
   *
   * @returns "auto", "light" or "dark" ("auto" when nothing usable is stored)
   */
  function read() {
    try {
      const stored = localStorage.getItem(KEY);
      return THEMES.some((theme) => theme.id === stored) ? stored : 'auto';
    } catch (error) {
      return 'auto';
    }
  }

  function apply(choice) {
    const root = document.documentElement;
    if (choice === 'auto')
      delete root.dataset.theme;
    else
      root.dataset.theme = choice;
    const shown = choice === 'auto' ? (system?.matches ? 'dark' : 'light') : choice;
    document.querySelector('meta[name="theme-color"]').content = BAR_COLOR[shown];
  }

  /**
   * @brief Applies a choice and keeps it for the next visit.
   *
   * @param choice - "auto", "light" or "dark"
   * @returns false when the device refused to store it
   */
  function choose(choice) {
    apply(choice);
    try {
      localStorage.setItem(KEY, choice);
      return true;
    } catch (error) {
      return false;
    }
  }

  apply(read());
  system?.addEventListener('change', () => apply(read()));

  Volley.theme = { THEMES, read, choose };
})(window.Volley = window.Volley || {});
