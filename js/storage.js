/**
 * Persistence and files: loading and saving the data, JSON and CSV exports, and the
 * browser download. The data is { players, matches, current }.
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
  const FORMULA_START = /^[=+\-@]/;

  function readRaw() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function keepCopy(raw) {
    const key = `${STORAGE_KEY}-corrupt-${Date.now()}`;
    try {
      localStorage.setItem(key, raw);
      return key;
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
   * @brief Names why stored text is unusable.
   *
   * @param raw - text read from the storage
   * @returns { data } when usable, { cause: text } otherwise
   */
  function inspect(raw) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      return { cause: `illisibles (${error.message})` };
    }
    if (!Array.isArray(data?.players) || !Array.isArray(data?.matches))
      return { cause: 'de forme inattendue (liste « players » ou « matches » absente)' };
    if (data.current && !data.matches.some((match) => match?.id === data.current))
      data.current = null;
    const found = Volley.backup.validate(data);
    return found ? { cause: `de forme inattendue (${found})` } : { data };
  }

  /**
   * @brief Loads the stored data. Unusable data is copied to another key, never lost.
   *
   * @returns { db, warnings } warnings is an array of messages to show, often empty
   */
  function load() {
    const raw = readRaw();
    if (raw === null)
      return { db: defaultData(), warnings: [] };
    const { data, cause } = inspect(raw);
    if (data)
      return { db: data, warnings: [] };
    const key = keepCopy(raw);
    const kept = key ? `copie brute gardée sous « ${key} »` : 'copie brute impossible';
    return {
      db: defaultData(),
      warnings: [`Données enregistrées ${cause} : ${kept}, effectif par défaut chargé.`],
    };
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

  /**
   * @brief Writes one quoted CSV cell, safe to open in a spreadsheet (CWE-1236).
   *
   * Example: "=1+1" -> "'=1+1" (shown as text, not computed); "Jack" -> "Jack"
   *
   * @param value - cell value; only a text starting with = + - or @ gets an apostrophe
   * @returns quoted cell
   */
  function csvCell(value) {
    const text = String(value ?? '');
    const safe = typeof value === 'string' && FORMULA_START.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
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
    return rows.map((row) => row.map(csvCell).join(';'));
  }

  function exportCsv(db) {
    const content = `${UTF8_BOM}${csvLines(db).join('\r\n')}`;
    download('claira-actions.csv', content, 'text/csv;charset=utf-8');
  }

  Volley.storage = { load, save, exportBackup, exportCsv };
})(window.Volley = window.Volley || {});
