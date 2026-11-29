/**
 * Application: state, user actions, rendering and start-up. Buttons and fields carry
 * data-action (click) or data-change (change) plus data-id / data-index / data-side /
 * data-field, read by two delegated listeners: no handler is written in the markup.
 */
(function (Volley) {
  const { SET_COUNT, MESSAGES, CONFIRMATIONS } = Volley.config;
  const { el, esc, byId, uid, today } = Volley.util;
  const { findMatch, matchResult, checkScores } = Volley.domain;
  const { load, save, exportBackup, exportCsv } = Volley.storage;
  const { readBackupFile } = Volley.backup;
  const { ask } = Volley.dialogs;

  const state = {
    db: null,
    warnings: [],
    notices: [],
    page: 'live',
    player: undefined,
    category: 0,
    statCategory: 0,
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

  const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

  /**
   * @brief Describes the focused control so the same control can be found after a render.
   *
   * @returns CSS selector, or null when nothing useful has the focus
   */
  function focusSelector() {
    const focused = document.activeElement;
    if (!focused || focused === document.body)
      return null;
    if (focused.id)
      return `#${CSS.escape(focused.id)}`;
    const parts = Object.entries(focused.dataset)
      .map(([name, value]) => `[data-${kebab(name)}="${CSS.escape(value)}"]`);
    return parts.length ? `${focused.tagName.toLowerCase()}${parts.join('')}` : null;
  }

  function restoreFocus(selector) {
    if (!selector)
      return;
    const target = document.querySelector(selector) || byId('main');
    target.focus({ preventScroll: true });
  }

  function noticeLine(message, action, index) {
    return el.p(
      { class: 'notice', role: 'alert' },
      el.span(esc(message)),
      action ? el.button({ 'data-action': action, 'data-index': index }, 'Fermer') : '',
    );
  }

  function renderNotices() {
    const lines = [
      ...state.warnings.map((message, index) => noticeLine(message, 'dismissWarning', index)),
      ...state.notices.map((message, index) => noticeLine(message, 'dismissNotice', index)),
      state.saved ? '' : noticeLine(MESSAGES.storageUnavailable),
    ];
    const html = lines.join('');
    if (byId('notices').innerHTML !== html)
      byId('notices').innerHTML = html;
  }

  function notify(message) {
    state.notices.push(message);
    renderNotices();
  }

  /**
   * @brief Draws every part of the page and brings the address in line with the state.
   *
   * @param replace - true when the entry is already in the history (start, Back)
   */
  function render(replace = false) {
    const selector = focusSelector();
    if (state.page === 'live')
      syncPlayer();
    byId('nav').innerHTML = Volley.views.nav(state);
    byId('theme').innerHTML = Volley.views.themeToggle();
    byId('view').innerHTML = Volley.views[state.page](state);
    renderNotices();
    Volley.router.sync(state, replace);
    restoreFocus(selector);
  }

  function update(replace = false) {
    persist();
    render(replace);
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

  async function cancelMatch() {
    const match = currentMatch();
    if (!match || match.done)
      return;
    if (!await ask(CONFIRMATIONS.cancelMatch(match.opp)))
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

  async function reopen() {
    if (!await ask(CONFIRMATIONS.reopenMatch))
      return;
    currentMatch().done = false;
    update();
  }

  async function removeMatch({ id }) {
    if (!await ask(CONFIRMATIONS.removeMatch))
      return;
    state.db.matches = state.db.matches.filter((match) => match.id !== id);
    if (state.db.current === id)
      state.db.current = null;
    if (state.selected === id)
      state.selected = 'all';
    update();
  }

  async function removePlayer({ id }) {
    if (!await ask(CONFIRMATIONS.removePlayer))
      return;
    state.db.players = state.db.players.filter((player) => player.id !== id);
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
    toggleTheme: () => {
      const next = Volley.theme.current() === 'dark' ? 'light' : 'dark';
      if (!Volley.theme.choose(next))
        notify(MESSAGES.themeNotKept);
      document.querySelector('.themetoggle')
        .setAttribute('aria-checked', String(next === 'dark'));
    },
    pickStatCategory: ({ index }) => {
      state.statCategory = Number(index);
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
    removeMatch,
    removePlayer,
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
    changeScore: ({ index, side }, field) => {
      const match = currentMatch();
      const points = Math.max(0, Math.floor(Number(field.value) || 0));
      match.scores[Number(index)][Number(side)] = field.value === '' ? '' : points;
      persist();
      byId('scoreSummary').textContent = matchResult(match).text;
      renderNotices();
    },
    editPlayer: ({ id, field: key }, field) => {
      state.db.players.find((player) => player.id === id)[key] = field.value.trim();
      persist();
      renderNotices();
    },
    addPlayer: () => {
      state.db.players.push({ id: uid(), n: 'Nouveau', num: '', pos: '' });
      update();
    },
    dismissNotice: ({ index }) => {
      state.notices.splice(Number(index), 1);
      render();
    },
    dismissWarning: ({ index }) => {
      state.warnings.splice(Number(index), 1);
      render();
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
    if (!element)
      return;
    const name = element.dataset[kind];
    if (!name.startsWith('dismiss')) {
      state.notices = [];
      renderNotices();
    }
    actions[name]?.(element.dataset, element);
  }

  async function importBackup(event) {
    const input = event.target;
    const file = input.files[0];
    if (file) {
      const { data, error } = await readBackupFile(file);
      if (error)
        notify(error);
      else if (await ask(CONFIRMATIONS.replaceData)) {
        state.db = { current: null, ...data };
        state.selected = 'all';
        state.page = 'history';
        update();
      }
    }
    input.value = '';
  }

  const applyAddress = () => Object.assign(
    state,
    Volley.router.decode(window.location.hash, state.db),
  );

  function start() {
    const { db, warnings } = load();
    state.db = db;
    state.warnings = warnings;
    state.player = state.db.players[0]?.id;
    document.addEventListener('click', (event) => dispatch(event, 'action'));
    document.addEventListener('change', (event) => dispatch(event, 'change'));
    byId('import').addEventListener('change', importBackup);
    window.addEventListener('popstate', () => {
      applyAddress();
      render(true);
    });
    applyAddress();
    update(true);
  }

  document.addEventListener('DOMContentLoaded', start);
})(window.Volley = window.Volley || {});
