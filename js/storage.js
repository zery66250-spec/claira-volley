/**
 * Persistence and files: loading and saving the data, backup validation, JSON and CSV
 * exports, and the browser download. The data is { players, matches, current }.
 */
(function (Volley) {
  const { STORAGE_KEY, DEFAULT_ROSTER, CATEGORIES } = Volley.config;
  const CSV_HEADER = [
    'Date',
    'Adversaire',
    'Set',
    'Joueur',
    'Numéro',
    'Catégorie',
    'Résultat',
  ];
  const UTF8_BOM = String.fromCharCode(0xfeff);

  function readStored() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      return null;
    }
  }

  function defaultData() {
    return {
      players: DEFAULT_ROSTER.map(([n, num, pos], rank) => ({ id: `p${rank}`, n, num, pos })),
      matches: [],
      current: null,
    };
  }

  /**
   * @brief Loads the stored data, or the default roster when nothing usable is stored.
   *
   * @returns data object
   */
  function load() {
    const stored = readStored();
    const usable = stored && Array.isArray(stored.players) && Array.isArray(stored.matches);
    return usable ? stored : defaultData();
  }

  /**
   * @brief Writes the data to the browser storage.
   *
   * @param db - data object
   * @returns true when saved, false when the storage refused
   */
  function save(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * @brief Tells whether parsed JSON has the shape of a backup.
   *
   * @param data - any parsed JSON
   * @returns true when players and matches are arrays and every match has arrays
   */
  function isValidBackup(data) {
    return Array.isArray(data?.players)
      && Array.isArray(data?.matches)
      && data.matches.every((match) => Array.isArray(match.events)
        && Array.isArray(match.players)
        && Array.isArray(match.scores));
  }

  /**
   * @brief Starts a browser download of generated content.
   *
   * @param name - file name
   * @param data - file content
   * @param type - MIME type
   */
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportBackup(db) {
    download('claira-sauvegarde.json', JSON.stringify(db, null, 2), 'application/json');
  }

  function csvLines(db) {
    const rows = [CSV_HEADER];
    for (const match of db.matches)
      for (const event of match.events) {
        const player = match.players.find((candidate) => candidate.id === event.p);
        const category = CATEGORIES[event.c];
        rows.push([
          match.date,
          match.opp,
          event.s,
          player?.n,
          player?.num,
          category.name,
          category.actions[event.a]?.label,
        ]);
      }
    return rows.map((row) => row
      .map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`)
      .join(';'));
  }

  function exportCsv(db) {
    const content = `${UTF8_BOM}${csvLines(db).join('\r\n')}`;
    download('claira-actions.csv', content, 'text/csv;charset=utf-8');
  }

  Volley.storage = { load, save, isValidBackup, exportBackup, exportCsv };
})(window.Volley = window.Volley || {});
