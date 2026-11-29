/**
 * Scores screen: points of each set, sets won, finish or reopen the match.
 */
(function (Volley) {
  const { el, esc } = Volley.util;
  const { findMatch, matchResult } = Volley.domain;
  const SIDES = ['Claira', 'adversaire'];

  function scoreRow(match, row, set) {
    const cells = row.map((value, side) => el.td(el.input({
      'aria-label': `Set ${set + 1} ${SIDES[side]}`,
      type: 'number',
      min: 0,
      inputmode: 'numeric',
      value,
      disabled: match.done,
      'data-change': 'changeScore',
      'data-index': set,
      'data-side': side,
    })));
    return el.tr(el.td(`Set ${set + 1}`), cells);
  }

  function matchButtons(match) {
    if (match.done)
      return el.button({ 'data-action': 'reopen' }, 'Corriger le match');
    return [
      el.button(
        { class: 'primary full', 'data-action': 'finish' },
        'Terminer et enregistrer le match',
      ),
      el.button(
        { class: 'full', 'data-action': 'go', 'data-id': 'live' },
        'Retour à la saisie',
      ),
      el.button(
        { class: 'full cancel-match', 'data-action': 'cancelMatch' },
        'Annuler le match en cours',
      ),
    ];
  }

  /**
   * @brief Renders the scores screen.
   *
   * @param state - application state
   * @returns HTML string
   */
  function scores(state) {
    const match = findMatch(state.db, state.db.current);
    if (!match)
      return el.section('Aucun match en cours.');
    return el.section(
      el.h2(`Scores · ${esc(match.opp)}`),
      el.div({ class: 'score', id: 'scoreSummary' }, matchResult(match).text),
      el.table(
        { class: 'scoretable' },
        el.thead(el.tr(el.th('Set'), el.th('Claira'), el.th('Adversaire'))),
        el.tbody(match.scores.map((row, set) => scoreRow(match, row, set))),
      ),
      el.p(
        { class: 'muted' },
        'Laisse les sets non joués vides. Le score n’est pas déduit des actions.',
      ),
      matchButtons(match),
    );
  }

  Volley.views = Volley.views || {};
  Volley.views.scores = scores;
})(window.Volley = window.Volley || {});
