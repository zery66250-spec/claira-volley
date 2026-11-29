/**
 * Team screen: roster editing, backup and restore, CSV export, appearance.
 */
(function (Volley) {
  const { el } = Volley.util;
  const { icon } = Volley.icons;

  const fullButton = (action, label) => el.button(
    { class: 'full', 'data-action': action },
    label,
  );

  function playerRow(player) {
    const field = (label, key, extra = {}) => el.input({
      'aria-label': label,
      ...extra,
      value: player[key],
      'data-change': 'editPlayer',
      'data-id': player.id,
      'data-field': key,
    });
    return el.div(
      { class: 'row player-row' },
      field('Nom', 'n'),
      field('Numéro', 'num', { class: 'player-number', placeholder: 'N°' }),
      field('Poste', 'pos'),
      el.button(
        {
          class: 'player-remove',
          'aria-label': `Retirer ${player.n || 'ce joueur'}`,
          'data-action': 'removePlayer',
          'data-id': player.id,
        },
        icon('close'),
      ),
    );
  }

  function themePicker() {
    const current = Volley.theme.read();
    return el.div(
      { class: 'themebar', role: 'group', 'aria-label': 'Apparence' },
      Volley.theme.THEMES.map((theme) => el.button(
        {
          class: theme.id === current ? 'active' : '',
          'aria-pressed': String(theme.id === current),
          'data-action': 'setTheme',
          'data-id': theme.id,
        },
        theme.label,
      )),
    );
  }

  /**
   * @brief Renders the team screen.
   *
   * @param state - application state
   * @returns HTML string
   */
  function team(state) {
    return [
      el.section(
        el.h2('Effectif'),
        el.p(
          { class: 'muted' },
          'Les changements s’appliquent aux nouveaux matchs ; '
            + 'les anciens gardent leur effectif.',
        ),
        state.db.players.length
          ? state.db.players.map(playerRow)
          : el.p(
            { class: 'empty' },
            'Aucun joueur : ajoute le premier avec le bouton ci-dessous.',
          ),
        el.button({ class: 'full', 'data-action': 'addPlayer' }, '+ Ajouter un joueur'),
      ),
      el.section(
        el.h2('Sauvegarde'),
        fullButton('backup', 'Exporter tous les matchs (JSON)'),
        fullButton('chooseImport', 'Restaurer une sauvegarde'),
        fullButton('exportCsv', 'Exporter les statistiques (CSV)'),
        el.p(
          { class: 'muted' },
          'La sauvegarde JSON permet de transférer les données vers un autre appareil.',
        ),
      ),
      el.section(
        el.h2('Apparence'),
        themePicker(),
        el.p(
          { class: 'muted' },
          '« Automatique » suit le réglage clair ou sombre de l’appareil.',
        ),
      ),
    ].flat().join('');
  }

  Volley.views = Volley.views || {};
  Volley.views.team = team;
})(window.Volley = window.Volley || {});
