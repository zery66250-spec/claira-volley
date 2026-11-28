/**
 * Live screen: new match form, then the entry of actions for the match in progress.
 */
(function (Volley) {
  const { CATEGORIES, SET_COUNT } = Volley.config;
  const { el, esc, today } = Volley.util;
  const { findMatch, matchResult } = Volley.domain;

  function newMatchForm() {
    return el.section(
      el.h2('🏐 Nouveau match'),
      el.label('Adversaire'),
      el.input({ id: 'opp', placeholder: 'Nom de l’équipe adverse' }),
      el.label('Date'),
      el.input({ id: 'date', type: 'date', value: today() }),
      el.button(
        { class: 'primary full', 'data-action': 'newMatch' },
        '▶ Démarrer le match',
      ),
    );
  }

  function setPicker(current) {
    const buttons = Array.from({ length: SET_COUNT }, (_, rank) => el.button(
      {
        class: rank + 1 === current ? 'active' : '',
        'data-action': 'changeSet',
        'data-index': rank + 1,
      },
      `S${rank + 1}`,
    ));
    return el.div({ class: 'row sets' }, buttons);
  }

  function playerPicker(match, playerId) {
    const buttons = match.players.map((player) => el.button(
      {
        class: player.id === playerId ? 'active' : '',
        'data-action': 'pickPlayer',
        'data-id': player.id,
      },
      `${player.num ? `#${esc(player.num)} ` : ''}${esc(player.n)}`,
    ));
    return el.div({ class: 'grid' }, buttons);
  }

  function categoryPicker(current) {
    const buttons = CATEGORIES.map((category, rank) => el.button(
      {
        class: rank === current ? 'active' : '',
        'data-action': 'pickCategory',
        'data-index': rank,
      },
      el.span(category.icon),
      category.name,
    ));
    return el.div({ class: 'categorybar' }, buttons);
  }

  function actionButtons(match, state) {
    const buttons = CATEGORIES[state.category].actions.map((action, rank) => {
      const taps = match.events.filter((event) => event.p === state.player
        && event.s === state.set
        && event.c === state.category
        && event.a === rank).length;
      return el.button(
        { class: action.tone, 'data-action': 'act', 'data-index': rank },
        el.span({ class: 'actionname' }, el.span(action.icon), action.label),
        el.b(`${taps} +`),
      );
    });
    return el.div({ class: 'actions' }, buttons);
  }

  function lastActionText(match, last) {
    if (!last)
      return 'Aucune action saisie';
    const name = match.players.find((player) => player.id === last.p)?.n;
    const category = CATEGORIES[last.c];
    return `Dernière : ${esc(name)} · S${last.s} · ${category.name} / `
      + category.actions[last.a].label;
  }

  function entryControls(match, state) {
    const player = match.players.find((candidate) => candidate.id === state.player)
      || match.players[0];
    const last = match.events.at(-1);
    return [
      setPicker(state.set),
      el.label('Joueur'),
      playerPicker(match, state.player),
      el.label('Action'),
      categoryPicker(state.category),
      el.h2(
        { class: 'player-title' },
        `${esc(player?.n)} · ${CATEGORIES[state.category].name}`,
      ),
      actionButtons(match, state),
      el.button(
        { class: 'full', 'data-action': 'undo', disabled: !last },
        '↶ Annuler la dernière action',
      ),
      el.p(
        { class: 'muted' },
        `${lastActionText(match, last)} · ${match.events.length} actions au total`,
      ),
      el.button(
        { class: 'full', 'data-action': 'go', 'data-id': 'scores' },
        '🏆 Saisir les scores / terminer',
      ),
      el.button(
        { class: 'full cancel-match', 'data-action': 'cancelMatch' },
        '🗑️ Annuler le match en cours',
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
