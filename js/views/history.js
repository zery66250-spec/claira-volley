/**
 * History screen: totals, the list of matches, and the comparison of finished matches.
 */
(function (Volley) {
  const { CATEGORIES } = Volley.config;
  const { el, esc } = Volley.util;
  const { matchResult, summaryShare } = Volley.domain;

  function totals(finished) {
    const wins = finished.filter((match) => matchResult(match).outcome === 'Victoire').length;
    return el.section(
      el.h2('Historique'),
      el.div(
        { class: 'totals' },
        el.div({ class: 'metric' }, 'Matchs', el.strong(finished.length)),
        el.div({ class: 'metric' }, 'Victoires', el.strong(wins)),
        el.div({ class: 'metric' }, 'Défaites', el.strong(finished.length - wins)),
      ),
    );
  }

  function matchCard(match) {
    const result = matchResult(match);
    const played = match.scores
      .filter((row) => row[0] !== '' || row[1] !== '')
      .map((row) => row.map(esc).join('–'))
      .join(' / ');
    return el.section(
      el.div(
        { class: 'row' },
        el.div(
          el.small(esc(match.date)),
          el.h2(esc(match.opp)),
          `${match.done ? result.outcome : 'En cours'} · ${result.text}`,
        ),
        el.button({ 'data-action': 'resume', 'data-id': match.id }, 'Ouvrir'),
      ),
      el.p(played || 'Scores non saisis'),
      el.button({ 'data-action': 'showStats', 'data-id': match.id }, 'Statistiques'),
      ' ',
      el.button(
        { class: 'danger', 'data-action': 'removeMatch', 'data-id': match.id },
        'Supprimer',
      ),
    );
  }

  function emptyHistory() {
    return el.section(
      el.h2('Aucun match enregistré'),
      el.p(
        { class: 'empty' },
        'Les matchs saisis apparaîtront ici, du plus récent au plus ancien.',
      ),
      el.button({ 'data-action': 'go', 'data-id': 'live' }, 'Démarrer un match'),
    );
  }

  function comparison(finished) {
    if (finished.length === 0)
      return el.section(
        el.h2('Comparaison des matchs terminés'),
        el.p(
          { class: 'empty' },
          'Aucun match terminé : la comparaison apparaît dès le premier.',
        ),
      );
    const heads = CATEGORIES.map((category) => el.th(category.name));
    const rows = finished.map((match) => el.tr(
      el.td(esc(`${match.opp} ${match.date}`)),
      el.td({ 'data-label': 'Score' }, matchResult(match).text),
      CATEGORIES.map((definition, category) => el.td(
        { 'data-label': definition.name },
        summaryShare(match.events, category),
      )),
    ));
    return el.section(
      el.h2('Comparaison des matchs terminés'),
      el.table(
        { class: 'rtable' },
        el.thead(el.tr(el.th('Match'), el.th('Score'), heads)),
        rows,
      ),
      el.p(
        { class: 'muted' },
        'Service : réussite ; réception : positives et parfaites ; '
          + 'contre et attaque : gagnants ; défense : réussites.',
      ),
    );
  }

  /**
   * @brief Renders the history screen.
   *
   * @param state - application state
   * @returns HTML string
   */
  function history(state) {
    const { matches } = state.db;
    const finished = matches.filter((match) => match.done);
    return [
      totals(finished),
      matches.length ? [...matches].reverse().map(matchCard) : emptyHistory(),
      comparison(finished),
    ].flat().join('');
  }

  Volley.views = Volley.views || {};
  Volley.views.history = history;
})(window.Volley = window.Volley || {});
