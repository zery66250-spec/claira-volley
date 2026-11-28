/**
 * Application: state, user actions, rendering and start-up. Buttons and fields carry
 * data-action (click) or data-change (change) plus data-id / data-index / data-side /
 * data-field, read by two delegated listeners: no handler is written in the markup.
 */
(function (Volley) {
  const { SET_COUNT, MESSAGES } = Volley.config;
  const { el, esc, byId, uid, today } = Volley.util;
  const { findMatch, matchResult, checkScores } = Volley.domain;
  const { load, save, exportBackup, exportCsv } = Volley.storage;
  const { readBackupFile } = Volley.backup;
  const { notify, ask } = Volley.dialogs;

  const state = {
    db: null,
    warnings: [],
    page: 'live',
    player: undefined,
    category: 0,
    set: 1,
    selected: 'all',
    saved: true,
  };

  const currentMatch = () => findMatch(state.db, state.db.current);

  function persist() {
    state.saved = save(state.db);
  }

  function resetEntry(match) {
    state.player = match?.players[0]?.id;
    state.set = 1;
    state.category = 0;
  }

  function syncPlayer() {
    const match = currentMatch();
    if (!match)
      return;
    const player = match.players.find((candidate) => candidate.id === state.player)
      || match.players[0];
    if (player)
      state.player = player.id;
  }

  function render() {
    if (state.page === 'live')
      syncPlayer();
    const messages = state.saved
      ? state.warnings
      : [...state.warnings, MESSAGES.storageUnavailable];
    const notices = messages.map((message) => el.p(
      { class: 'notice', role: 'alert' },
      esc(message),
    ));
    byId('nav').innerHTML = Volley.views.nav(state);
    byId('main').innerHTML = notices.join('') + Volley.views[state.page](state);
  }

  function update() {
    persist();
    render();
  }

  function newMatch() {
    const opponent = byId('opp').value.trim();
    if (!opponent)
      return notify(MESSAGES.opponentRequired);
    const match = {
      id: uid(),
      opp: opponent,
      date: byId('date').value || today(),
      players: state.db.players.map((player) => ({ ...player })),
      events: [],
      scores: Array.from({ length: SET_COUNT }, () => ['', '']),
      done: false,
    };
    state.db.matches.push(match);
    state.db.current = match.id;
    resetEntry(match);
    return update();
  }

  function cancelMatch() {
    const match = currentMatch();
    if (!match || match.done)
      return;
    if (!ask(MESSAGES.cancelMatch(match.opp)))
      return;
    state.db.matches = state.db.matches.filter((candidate) => candidate.id !== match.id);
    state.db.current = null;
    if (state.selected === match.id)
      state.selected = 'all';
    resetEntry(null);
    state.player = state.db.players[0]?.id;
    state.page = 'live';
    update();
  }

  function finish() {
    const match = currentMatch();
    const check = checkScores(match);
    if (check.error)
      return notify(check.error);
    match.done = true;
    state.page = 'stats';
    state.selected = match.id;
    return update();
  }

  function reopen() {
    if (!ask(MESSAGES.reopenMatch))
      return;
    currentMatch().done = false;
    update();
  }

  const actions = {
    go: ({ id }) => {
      state.page = id;
      render();
    },
    pickPlayer: ({ id }) => {
      state.player = id;
      render();
    },
    changeSet: ({ index }) => {
      state.set = Number(index);
      render();
    },
    pickCategory: ({ index }) => {
      state.category = Number(index);
      render();
    },
    act: ({ index }) => {
      const match = currentMatch();
      if (!match || match.done || !match.players.some((p) => p.id === state.player))
        return;
      match.events.push({
        p: state.player,
        s: state.set,
        c: state.category,
        a: Number(index),
      });
      update();
    },
    undo: () => {
      const match = currentMatch();
      if (!match || match.done)
        return;
      match.events.pop();
      update();
    },
    newMatch,
    cancelMatch,
    finish,
    reopen,
    start: () => {
      state.db.current = null;
      state.page = 'live';
      update();
    },
    resume: ({ id }) => {
      state.db.current = id;
      resetEntry(currentMatch());
      state.page = 'live';
      update();
    },
    showStats: ({ id }) => {
      state.selected = id;
      state.page = 'stats';
      render();
    },
    selectMatch: (_, field) => {
      state.selected = field.value;
      render();
    },
    removeMatch: ({ id }) => {
      if (!ask(MESSAGES.removeMatch))
        return;
      state.db.matches = state.db.matches.filter((match) => match.id !== id);
      if (state.db.current === id)
        state.db.current = null;
      if (state.selected === id)
        state.selected = 'all';
      update();
    },
    changeScore: ({ index, side }, field) => {
      const match = currentMatch();
      const points = Math.max(0, Math.floor(Number(field.value) || 0));
      match.scores[Number(index)][Number(side)] = field.value === '' ? '' : points;
      persist();
      byId('scoreSummary').textContent = matchResult(match).text;
    },
    editPlayer: ({ id, field: key }, field) => {
      state.db.players.find((player) => player.id === id)[key] = field.value.trim();
      persist();
    },
    delPlayer: ({ id }) => {
      if (!ask(MESSAGES.removePlayer))
        return;
      state.db.players = state.db.players.filter((player) => player.id !== id);
      update();
    },
    addPlayer: () => {
      state.db.players.push({ id: uid(), n: 'Nouveau', num: '', pos: '' });
      update();
    },
    backup: () => exportBackup(state.db),
    exportCsv: () => exportCsv(state.db),
    chooseImport: () => byId('import').click(),
    print: () => window.print(),
  };

  /**
   * @brief Runs the action named by the nearest element carrying data-<kind>.
   *
   * @param event - click or change event
   * @param kind - "action" or "change"
   */
  function dispatch(event, kind) {
    const element = event.target.closest(`[data-${kind}]`);
    if (element)
      actions[element.dataset[kind]]?.(element.dataset, element);
  }

  async function importBackup(event) {
    const input = event.target;
    const file = input.files[0];
    if (file) {
      const { data, error } = await readBackupFile(file);
      if (error)
        notify(error);
      else if (ask(MESSAGES.replaceData)) {
        state.db = { current: null, ...data };
        state.page = 'history';
        update();
      }
    }
    input.value = '';
  }

  function start() {
    const { db, warnings } = load();
    state.db = db;
    state.warnings = warnings;
    state.player = state.db.players[0]?.id;
    document.addEventListener('click', (event) => dispatch(event, 'action'));
    document.addEventListener('change', (event) => dispatch(event, 'change'));
    byId('import').addEventListener('change', importBackup);
    update();
  }

  document.addEventListener('DOMContentLoaded', start);
})(window.Volley = window.Volley || {});
