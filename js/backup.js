/**
 * Reading and checking a backup file chosen by the user. Every refusal names the file,
 * the place in the data and the value received: one message per cause, nothing is
 * stored before the whole file is valid.
 */
(function (Volley) {
  const { SET_COUNT, CATEGORIES, MAX_BACKUP_BYTES } = Volley.config;
  const { checkScores: checkFinished } = Volley.domain;
  const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  const MIB = 1024 * 1024;
  const MAX_SHOWN = 40;
  const ROOT = 'racine du fichier';

  const isRecord = (value) => value !== null
    && typeof value === 'object'
    && !Array.isArray(value);
  const isText = (value) => typeof value === 'string';
  const isFilled = (value) => isText(value) && value !== '';
  const isDate = (value) => {
    const time = isText(value) && DATE_PATTERN.test(value) ? Date.parse(value) : NaN;
    return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
  };
  const isScore = (value) => value === ''
    || (typeof value === 'number' && Number.isFinite(value) && value >= 0);
  const isIndex = (value, size) => Number.isInteger(value) && value >= 0 && value < size;

  function show(value) {
    if (value === undefined)
      return 'absent';
    const text = JSON.stringify(value);
    return text.length > MAX_SHOWN ? `${text.slice(0, MAX_SHOWN)}...` : text;
  }

  function problem(where, field, expected, value) {
    const received = show(value);
    const wanted = `valeur attendue : ${expected}`;
    return `${where}, champ « ${field} » : ${wanted} ; reçu : ${received}.`;
  }

  function firstProblem(record, where, rules) {
    for (const [field, expected, valid] of rules)
      if (!valid(record[field]))
        return problem(where, field, expected, record[field]);
    return null;
  }

  /**
   * @brief Checks every item of a list with one function.
   *
   * @param list - value expected to be a list
   * @param where - place of the list, for the message
   * @param field - name of the list field
   * @param check - function (item, where) returning a message or null
   * @returns first message found, or null
   */
  function checkItems(list, where, field, check) {
    if (!Array.isArray(list))
      return problem(where, field, 'une liste', list);
    for (const [rank, item] of list.entries()) {
      const place = `${where}, ${field} n° ${rank + 1}`;
      const found = isRecord(item)
        ? check(item, place)
        : `${place} : un objet est attendu (reçu : ${show(item)}).`;
      if (found)
        return found;
    }
    return null;
  }

  const checkPlayer = (player, where) => firstProblem(player, where, [
    ['id', 'un texte non vide', isFilled],
    ['n', 'un texte', isText],
    ['num', 'un texte', isText],
    ['pos', 'un texte', isText],
  ]);

  function checkEvent(event, where) {
    const actionCount = CATEGORIES[event.c]?.actions.length ?? 0;
    const isSet = (value) => Number.isInteger(value) && value >= 1 && value <= SET_COUNT;
    return firstProblem(event, where, [
      ['p', 'un identifiant de joueur (texte)', isText],
      ['s', `un entier de 1 à ${SET_COUNT}`, isSet],
      [
        'c',
        `un entier de 0 à ${CATEGORIES.length - 1}`,
        (value) => isIndex(value, CATEGORIES.length),
      ],
      [
        'a',
        `un entier de 0 à ${Math.max(actionCount - 1, 0)}`,
        (value) => isIndex(value, actionCount),
      ],
    ]);
  }

  function checkScores(scores, where) {
    if (!Array.isArray(scores) || scores.length !== SET_COUNT)
      return problem(where, 'scores', `une liste de ${SET_COUNT} sets`, scores);
    for (const [set, pair] of scores.entries())
      if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(isScore))
        return problem(
          where,
          `scores, set ${set + 1}`,
          'deux valeurs vides ou des nombres positifs ou nuls',
          pair,
        );
    return null;
  }

  const checkDone = (match, where) => (match.done && checkFinished(match).error
    ? problem(where, 'done', 'vrai seulement si les scores forment un match terminé', true)
    : null);

  const checkMatch = (match, where) => firstProblem(match, where, [
    ['id', 'un texte non vide', isFilled],
    ['opp', 'un texte non vide', isFilled],
    ['date', 'une date AAAA-MM-JJ existante', isDate],
    ['done', 'vrai ou faux', (v) => typeof v === 'boolean'],
  ])
    || checkItems(match.players, where, 'players', checkPlayer)
    || checkItems(match.events, where, 'events', checkEvent)
    || checkScores(match.scores, where)
    || checkDone(match, where);

  const hasDuplicates = (ids) => new Set(ids).size !== ids.length;

  /**
   * @brief Checks the shape and the values of parsed backup data.
   *
   * @param data - parsed JSON
   * @returns a message naming the first problem, or null when the data is valid
   */
  function validate(data) {
    if (!isRecord(data))
      return `La sauvegarde doit être un objet JSON (reçu : ${show(data)}).`;
    const found = checkItems(data.players, ROOT, 'players', checkPlayer)
      || checkItems(data.matches, ROOT, 'matches', checkMatch);
    if (found)
      return found;
    const matchIds = data.matches.map((match) => match.id);
    if (hasDuplicates(data.players.map((player) => player.id)))
      return `${ROOT}, champ « players » : deux joueurs portent le même identifiant.`;
    if (hasDuplicates(matchIds))
      return `${ROOT}, champ « matches » : deux matchs portent le même identifiant.`;
    const current = data.current ?? null;
    if (current !== null && !matchIds.includes(current))
      return problem(ROOT, 'current', 'null ou l’identifiant d’un match', current);
    return null;
  }

  async function parse(file, prefix) {
    let text;
    try {
      text = await file.text();
    } catch (error) {
      return { error: `${prefix} : lecture impossible (${error.message}).` };
    }
    try {
      return { data: JSON.parse(text) };
    } catch (error) {
      return { error: `${prefix} : JSON mal formé (${error.message}).` };
    }
  }

  /**
   * @brief Reads a chosen file and checks it is a valid backup.
   *
   * @param file - File object from the file input
   * @returns { data } when valid, { error: message } when refused
   */
  async function readBackupFile(file) {
    const prefix = `Sauvegarde refusée « ${file.name} »`;
    if (file.size === 0)
      return { error: `${prefix} : fichier vide.` };
    if (file.size > MAX_BACKUP_BYTES) {
      const size = (file.size / MIB).toFixed(1).replace('.', ',');
      const limit = MAX_BACKUP_BYTES / MIB;
      return { error: `${prefix} : ${size} Mio, la limite est ${limit} Mio.` };
    }
    const parsed = await parse(file, prefix);
    if (parsed.error)
      return parsed;
    const found = validate(parsed.data);
    return found ? { error: `${prefix} : ${found}` } : { data: parsed.data };
  }

  Volley.backup = { readBackupFile, validate };
})(window.Volley = window.Volley || {});
