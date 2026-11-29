/**
 * Theme: light by default, dark when the user flips the switch of the header. The choice
 * has its own storage key, apart from the match data and the backups.
 */
(function (Volley) {
  const KEY = 'claira-volley-theme';
  const BAR_COLOR = { light: '#0b1d36', dark: '#040b18' };

  /**
   * @brief Reads the stored choice.
   *
   * @returns "dark" or "light" ("light" when nothing usable is stored)
   */
  function read() {
    try {
      return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
    } catch (error) {
      return 'light';
    }
  }

  function apply(choice) {
    const root = document.documentElement;
    if (choice === 'dark')
      root.dataset.theme = 'dark';
    else
      delete root.dataset.theme;
    document.querySelector('meta[name="theme-color"]').content = BAR_COLOR[choice];
  }

  /**
   * @brief Tells which theme the page shows now, whatever the storage kept.
   *
   * @returns "dark" or "light"
   */
  function current() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  /**
   * @brief Applies a choice and keeps it for the next visit.
   *
   * @param choice - "light" or "dark"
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

  Volley.theme = { read, current, choose };
})(window.Volley = window.Volley || {});
