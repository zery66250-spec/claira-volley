/**
 * Statistics screen: match or season selector, then one section per category.
 */
(function (Volley) {
  const { CATEGORIES, NO_DATA } = Volley.config;
  const { el, esc } = Volley.util;
  const { icon } = Volley.icons;
  const { sum, tally, percent, statValues, matchResult } = Volley.domain;

  function distribution(category, counts, total) {
    const actions = CATEGORIES[category].actions;
    const color = (action) => `var(--tone-${action.tone})`;
    const segments = counts.map((count, rank) => el.div({
      style: `width:${total ? 100 * count / total : 0}%;background:${color(actions[rank])}`,
    }));
    const legend = counts.map((count, rank) => el.span(
      el.i({ style: `background:${color(actions[rank])}` }),
      `${actions[rank].label} · ${percent(count, total)}`,
    ));
    return [
      el.div({ class: 'resultbar', 'aria-hidden': 'true' }, segments),
      el.div({ class: 'legend' }, legend),
    ];
  }

  const cell = (column, value) => el.td(
    { 'data-label': column.head, 'data-key': column.key ? '' : false },
    value,
  );

  function playerRow(category, player, events) {
    const own = events.filter((event) => event.p === player.id);
    const values = statValues(category, tally(own, category));
    const columns = CATEGORIES[category].columns;
    return el.tr(
      el.td({ 'data-key': '' }, esc(player.n)),
      values.map((value, rank) => cell(columns[rank], value)),
    );
  }

  function playersTable(category, events, players, heads, team) {
    if (players.length === 0)
      return el.p(
        { class: 'empty' },
        'Aucun joueur sur ce match : pas de statistiques individuelles.',
      );
    return el.table(
      { class: 'statstable rtable' },
      el.thead(el.tr(el.th({ 'data-key': '' }, 'Joueur'), heads)),
      el.tbody(players.map((player) => playerRow(category, player, events))),
      el.tfoot(el.tr(
        el.th({ 'data-key': '' }, 'Équipe'),
        team.map((value, rank) => cell(CATEGORIES[category].columns[rank], value)),
      )),
    );
  }

  const hasPlayed = (category, events) => (player) => events
    .some((event) => event.p === player.id && event.c === category);

  function idleLine(idle) {
    return idle.length
      ? el.p(
        { class: 'idle' },
        el.b('Sans action :'),
        ` ${idle.map((player) => esc(player.n)).join(', ')}`,
      )
      : '';
  }

  function categorySection(category, events, players, shown) {
    const definition = CATEGORIES[category];
    const counts = tally(events, category);
    const total = sum(counts);
    const team = statValues(category, counts);
    const heads = definition.columns.map((column) => el.th(
      { 'data-key': column.key ? '' : false },
      column.head,
    ));
    const active = players.filter(hasPlayed(category, events));
    const idle = players.filter((player) => !active.includes(player));
    return el.section(
      { class: shown ? 'statsection' : 'statsection off' },
      el.h2(icon(definition.icon), el.span(definition.name)),
      distribution(category, counts, total),
      active.length
        ? playersTable(category, events, active, heads, team)
        : el.p({ class: 'empty' }, 'Aucune action saisie dans cette catégorie.'),
      idleLine(active.length ? idle : []),
      el.small(`Les pourcentages sont calculés sur ${total} action(s) saisie(s) `
        + 'pour cette catégorie.'),
    );
  }

  function categoryPicker(current) {
    const buttons = CATEGORIES.map((definition, rank) => el.button(
      {
        class: rank === current ? 'active' : '',
        'aria-pressed': String(rank === current),
        'data-action': 'pickStatCategory',
        'data-index': rank,
      },
      icon(definition.icon),
      el.span(definition.name),
    ));
    return el.div(
      { class: 'categorybar', role: 'group', 'aria-label': 'Catégorie affichée' },
      buttons,
    );
  }

  function categorySections(matches, current) {
    const players = new Map();
    for (const match of matches)
      for (const player of match.players)
        players.set(player.id, player);
    const events = matches.flatMap((match) => match.events);
    return [
      categoryPicker(current),
      ...CATEGORIES.map((_, category) => categorySection(
        category,
        events,
        [...players.values()],
        category === current,
      )),
    ];
  }

  function matchSummary(match) {
    const result = matchResult(match);
    const rows = match.scores
      .map((row, set) => (row.every((value) => value === '')
        ? ''
        : el.tr(el.td(`Set ${set + 1}`), el.td(esc(row[0])), el.td(esc(row[1])))));
    return [
      el.h3(`Claira – ${esc(match.opp)}`),
      el.div({ class: 'score' }, `${result.text} · ${result.outcome}`),
      el.table(el.tr(el.th('Set'), el.th('Claira'), el.th('Adversaire')), rows),
    ];
  }

  function matchSelector(state) {
    const options = state.db.matches.map((match) => el.option(
      { value: match.id, selected: state.selected === match.id },
      esc(`${match.date} · ${match.opp}`) + (match.done ? '' : ' (en cours)'),
    ));
    return el.select(
      { id: 'match-select', 'data-change': 'selectMatch' },
      el.option(
        { value: 'all', selected: state.selected === 'all' },
        'Saison : matchs terminés',
      ),
      options,
    );
  }

  /**
   * @brief Renders the statistics screen.
   *
   * @param state - application state
   * @returns HTML string
   */
  function stats(state) {
    const { matches } = state.db;
    const season = state.selected === 'all';
    const shown = season
      ? matches.filter((match) => match.done)
      : matches.filter((match) => match.id === state.selected);
    return [
      el.section(
        el.h2('Bilan statistique'),
        el.label({ for: 'match-select' }, 'Match ou saison'),
        matchSelector(state),
        season || !shown[0] ? '' : matchSummary(shown[0]),
        el.p(
          { class: 'muted' },
          'Les pourcentages collectifs sont calculés sur les totaux de l’équipe, '
            + `pas sur la moyenne des joueurs. ${NO_DATA} = aucune donnée.`,
        ),
        el.button({ class: 'full', 'data-action': 'print' }, 'Imprimer le bilan / PDF'),
      ),
      shown.length
        ? categorySections(shown, state.statCategory)
        : el.section('Pas encore de statistiques pour cette sélection.'),
    ].flat().join('');
  }

  Volley.views = Volley.views || {};
  Volley.views.stats = stats;
})(window.Volley = window.Volley || {});
