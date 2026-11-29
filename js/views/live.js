/**
 * Live screen: new match form, then the entry of actions for the match in progress.
 */
(function (Volley) {
  const { CATEGORIES, SET_COUNT } = Volley.config;
  const { el, esc, today } = Volley.util;
  const { icon } = Volley.icons;
  const { findMatch, matchResult } = Volley.domain;

  function newMatchForm() {
    return el.section(
      el.h2('Nouveau match'),
      el.label({ for: 'opp' }, 'Adversaire'),
      el.input({ id: 'opp', placeholder: 'Nom de l’équipe adverse' }),
      el.label({ for: 'date' }, 'Date'),
      el.input({ id: 'date', type: 'date', value: today() }),
      el.button(
        { class: 'primary full', 'data-action': 'newMatch' },
        'Démarrer le match',
      ),
    );
  }

  function setPicker(current) {
    const buttons = Array.from({ length: SET_COUNT }, (_, rank) => el.button(
      {
        class: rank + 1 === current ? 'active' : '',
        'aria-pressed': String(rank + 1 === current),
        'data-action': 'changeSet',
        'data-index': rank + 1,
      },
      `S${rank + 1}`,
    ));
    return el.div({ class: 'row sets', role: 'group', 'aria-label': 'Set' }, buttons);
  }

  function playerPicker(match, playerId) {
    const buttons = match.players.map((player) => el.button(
      {
        class: player.id === playerId ? 'active' : '',
        'aria-pressed': String(player.id === playerId),
        'data-action': 'pickPlayer',
        'data-id': player.id,
      },
      `${player.num ? `#${esc(player.num)} ` : ''}${esc(player.n)}`,
    ));
    return el.div(
      { class: 'grid', role: 'group', 'aria-labelledby': 'players-label' },
      buttons,
    );
  }

  function categoryPicker(current) {
    const buttons = CATEGORIES.map((category, rank) => el.button(
      {
        class: rank === current ? 'active' : '',
        'aria-pressed': String(rank === current),
        'data-action': 'pickCategory',
        'data-index': rank,
      },
      icon(category.icon),
      el.span(category.name),
    ));
    return el.div(
      { class: 'categorybar', role: 'group', 'aria-labelledby': 'actions-label' },
      buttons,
    );
  }

  function actionButtons(match, state) {
    const buttons = CATEGORIES[state.category].actions.map((action, rank) => {
      const taps = match.events.filter((event) => event.p === state.player
        && event.s === state.set
        && event.c === state.category
        && event.a === rank).length;
      return el.button(
        { class: action.tone, 'data-action': 'act', 'data-index': rank },
        el.span({ class: 'actionname' }, icon(action.tone), el.span(action.label)),
        el.span(
          { class: 'tap' },
          el.small(`${taps} saisie${taps > 1 ? 's' : ''}`),
          el.i({ 'aria-hidden': 'true' }, '+1'),
        ),
      );
    });
    return el.div({ class: 'actions', role: 'group', 'aria-label': 'Résultat' }, buttons);
  }

  function lastActionText(match, last) {
    if (!last)
      return 'Aucune action saisie';
    const name = match.players.find((player) => player.id === last.p)?.n;
    const category = CATEGORIES[last.c];
    return `Dernière : ${esc(name)} · S${last.s} · ${category.name} / `
      + category.actions[last.a].label;
  }

  function noPlayers() {
    return [
      el.p(
        { class: 'empty' },
        'Aucun joueur dans l’effectif : ajoute des joueurs pour saisir des actions.',
      ),
      el.button({ 'data-action': 'go', 'data-id': 'team' }, 'Ouvrir l’équipe'),
      el.button(
        { class: 'full cancel-match', 'data-action': 'cancelMatch' },
        'Annuler le match en cours',
      ),
    ];
  }

  function entryControls(match, state) {
    const player = match.players.find((candidate) => candidate.id === state.player)
      || match.players[0];
    const last = match.events.at(-1);
    if (match.players.length === 0)
      return noPlayers();
    return [
      setPicker(state.set),
      el.div({ class: 'field-label', id: 'players-label' }, 'Joueur'),
      playerPicker(match, state.player),
      el.div({ class: 'field-label', id: 'actions-label' }, 'Action'),
      categoryPicker(state.category),
      el.h2(
        { class: 'player-title' },
        `${esc(player?.n)} · ${CATEGORIES[state.category].name}`,
      ),
      el.p({ class: 'muted' }, 'Touchez un résultat pour l’ajouter.'),
      actionButtons(match, state),
      el.button(
        { class: 'full', 'data-action': 'undo', disabled: !last },
        [icon('undo'), 'Annuler la dernière action'],
      ),
      el.p(
        { class: 'muted' },
        `${lastActionText(match, last)} · ${match.events.length} actions au total`,
      ),
      el.button(
        { class: 'full', 'data-action': 'go', 'data-id': 'scores' },
        'Saisir les scores ou terminer',
      ),
      el.button(
        { class: 'full cancel-match', 'data-action': 'cancelMatch' },
        'Annuler le match en cours',
      ),
    ];
  }

  function finishedControls() {
    return [
      el.p('Match terminé.'),
      el.button({ 'data-action': 'start' }, 'Nouveau match'),
      ' ',
      el.button({ 'data-action': 'go', 'data-id': 'stats' }, 'Bilan'),
    ];
  }

  /**
   * @brief Renders the live screen.
   *
   * @param state - application state
   * @returns HTML string
   */
  function live(state) {
    const match = findMatch(state.db, state.db.current);
    if (!match)
      return newMatchForm();
    return el.section(
      el.div(
        { class: 'row' },
        el.div(el.small(esc(match.date)), el.h2(`Claira – ${esc(match.opp)}`)),
        el.div(
          { class: 'score' },
          matchResult(match).text,
          el.small({ class: 'score-caption' }, 'sets gagnés'),
        ),
      ),
      match.done ? finishedControls() : entryControls(match, state),
    );
  }

  Volley.views = Volley.views || {};
  Volley.views.live = live;
})(window.Volley = window.Volley || {});
