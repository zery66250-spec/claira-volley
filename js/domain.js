/**
 * Match and statistics logic. No access to the page or to the storage.
 * A match is { id, opp, date, players, events, scores, done }; an event is
 * { p: player id, s: set, c: category index, a: action index }.
 */
(function (Volley) {
  const {
    SET_COUNT,
    SETS_TO_WIN,
    SET_TARGET,
    DECIDING_SET_TARGET,
    MIN_LEAD,
    NO_DATA,
    CATEGORIES,
    MESSAGES,
  } = Volley.config;

  const sum = (values) => values.reduce((total, value) => total + value, 0);

  const findMatch = (db, id) => db.matches.find((match) => match.id === id);

  /**
   * @brief Counts the events of a category, per action.
   *
   * @param events - array of events
   * @param category - category index
   * @returns array of counts, one per action of the category
   */
  function tally(events, category) {
    return CATEGORIES[category].actions.map((_, action) => events.filter(
      (event) => event.c === category && event.a === action,
    ).length);
  }

  /**
   * @brief Formats a share with one decimal and a comma.
   *
   * @param part - numerator
   * @param whole - denominator
   * @returns "83,3 %", or the no-data text when whole is 0
   */
  function percent(part, whole) {
    return whole ? `${(100 * part / whole).toFixed(1).replace('.', ',')} %` : NO_DATA;
  }

  /**
   * @brief Values of the statistics columns of a category, in column order.
   *
   * @param category - category index
   * @param counts - result of tally for the same category
   * @returns array of numbers and formatted shares
   */
  function statValues(category, counts) {
    const total = sum(counts);
    return CATEGORIES[category].columns.map((column) => {
      if (!column.indexes)
        return total;
      const part = sum(column.indexes.map((index) => counts[index]));
      return column.percent ? percent(part, total) : part;
    });
  }

  /**
   * @brief The share shown for a category in the history comparison.
   *
   * @param events - array of events
   * @param category - category index
   * @returns formatted share
   */
  function summaryShare(events, category) {
    const counts = tally(events, category);
    const part = sum(CATEGORIES[category].summary.map((index) => counts[index]));
    return percent(part, sum(counts));
  }

  /**
   * @brief Sets won by each side, from the scores entered so far.
   *
   * @param match - a match
   * @returns { home, away, text: "3 – 1", outcome: Victoire | Défaite | En cours }
   */
  function matchResult(match) {
    let home = 0;
    let away = 0;
    for (const [x, y] of match.scores) {
      if (x === '' || y === '')
        continue;
      const target = home + away === SET_COUNT - 1 ? DECIDING_SET_TARGET : SET_TARGET;
      const decided = Math.max(+x, +y) >= target && Math.abs(x - y) >= MIN_LEAD;
      if (!decided)
        continue;
      if (+x > +y)
        home++;
      else
        away++;
    }
    let outcome = 'En cours';
    if (home === SETS_TO_WIN)
      outcome = 'Victoire';
    else if (away === SETS_TO_WIN)
      outcome = 'Défaite';
    return { home, away, text: `${home} – ${away}`, outcome };
  }

  /**
   * @brief Finds the last event recorded for a player, set, category and action.
   *
   * @param events - list of events of a match
   * @param key - { p, s, c, a } of the wanted event
   * @returns index in the list, or -1 when none matches
   */
  function lastIndexOfAction(events, key) {
    for (let rank = events.length - 1; rank >= 0; rank--) {
      const event = events[rank];
      if (event.p === key.p && event.s === key.s && event.c === key.c && event.a === key.a)
        return rank;
    }
    return -1;
  }

  /**
   * @brief Checks that the scores describe a finished match.
   *
   * @param match - a match
   * @returns { ok: true } or { error: message to show }
   */
  function checkScores(match) {
    let home = 0;
    let away = 0;
    let ended = false;
    for (let set = 0; set < SET_COUNT; set++) {
      const [x, y] = match.scores[set];
      if (x === '' && y === '') {
        ended = true;
        continue;
      }
      const target = set === SET_COUNT - 1 ? DECIDING_SET_TARGET : SET_TARGET;
      const invalid = ended
        || x === ''
        || y === ''
        || Math.max(x, y) < target
        || Math.abs(x - y) < MIN_LEAD
        || home === SETS_TO_WIN
        || away === SETS_TO_WIN;
      if (invalid)
        return { error: MESSAGES.scoresInvalid };
      if (x > y)
        home++;
      else
        away++;
    }
    const finished = home === SETS_TO_WIN || away === SETS_TO_WIN;
    return finished ? { ok: true } : { error: MESSAGES.scoresIncomplete };
  }

  Volley.domain = {
    lastIndexOfAction,
    sum,
    findMatch,
    tally,
    percent,
    statValues,
    summaryShare,
    matchResult,
    checkScores,
  };
})(window.Volley = window.Volley || {});
