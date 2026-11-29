/**
 * Static definitions: storage key, scoring rules, screens, categories, default roster
 * and user-facing messages. Category columns are declarative: adding a statistic is
 * adding a line, not code.
 */
(function (Volley) {
  const STORAGE_KEY = 'claira-volley-v1';
  const SET_COUNT = 5;
  const SETS_TO_WIN = 3;
  const SET_TARGET = 25;
  const DECIDING_SET_TARGET = 15;
  const MIN_LEAD = 2;
  const NO_DATA = 'n/d';
  const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

  const SCREENS = [
    { id: 'live', label: 'Direct' },
    { id: 'scores', label: 'Scores' },
    { id: 'stats', label: 'Stats' },
    { id: 'history', label: 'Historique' },
    { id: 'team', label: 'Équipe' },
  ];

  const DEFAULT_ROSTER = [
    ['Jack', '1', 'Passeur'],
    ['Rémi L', '10', 'R4-1'],
    ['Yacine', '6', 'Pointu'],
    ['Laurent', '9', 'R4-2'],
    ['Jules', '7', 'R4-2'],
    ['Gabin', '', 'R4-2'],
    ['Mory', '', 'Central'],
    ['Rémi', '', 'Central'],
    ['Sanchez', '', 'Central'],
  ];

  const total = { head: 'Total', key: true };
  const count = (head, ...indexes) => ({ head, indexes });
  const share = (head, ...indexes) => ({ head, indexes, percent: true });
  const key = (column) => ({ ...column, key: true });

  /*
   * actions: label and tone (good, neutral, warn, bad) of each result.
   * summary: indexes of the results counted in the history comparison.
   * columns: statistics table, a count or a share of the listed results.
   */
  const CATEGORIES = [
    {
      name: 'Service',
      icon: 'service',
      actions: [
        { label: 'Safe', tone: 'neutral' },
        { label: 'Ace', tone: 'good' },
        { label: 'Raté', tone: 'bad' },
      ],
      summary: [0, 1],
      columns: [
        total,
        count('Réussis', 0, 1),
        count('Safe', 0),
        count('Aces', 1),
        count('Ratés', 2),
        key(share('% réussite', 0, 1)),
        share('% aces', 1),
        share('% ratés', 2),
      ],
    },
    {
      name: 'Réception',
      icon: 'reception',
      actions: [
        { label: 'Parfaite', tone: 'good' },
        { label: 'Positive', tone: 'neutral' },
        { label: 'Négative', tone: 'warn' },
        { label: 'Ratée', tone: 'bad' },
      ],
      summary: [0, 1],
      columns: [
        total,
        count('Parfaites', 0),
        count('Positives', 1),
        count('Négatives', 2),
        count('Ratées', 3),
        share('% parfaites', 0),
        key(share('% positives + parfaites', 0, 1)),
        share('% ratées', 3),
      ],
    },
    {
      name: 'Contre',
      icon: 'block',
      actions: [
        { label: 'Gagnant', tone: 'good' },
        { label: 'Positif', tone: 'neutral' },
        { label: 'Raté', tone: 'bad' },
      ],
      summary: [0],
      columns: [
        total,
        count('Gagnants', 0),
        count('Positifs', 1),
        count('Ratés', 2),
        key(share('% gagnants', 0)),
        share('% gagnants + positifs', 0, 1),
        share('% ratés', 2),
      ],
    },
    {
      name: 'Attaque',
      icon: 'attack',
      actions: [
        { label: 'Gagnante', tone: 'good' },
        { label: 'Défendue', tone: 'neutral' },
        { label: 'Ratée', tone: 'bad' },
      ],
      summary: [0],
      columns: [
        total,
        count('Gagnantes', 0),
        count('Défendues', 1),
        count('Ratées', 2),
        key(share('% gagnantes', 0)),
        share('% ratées', 2),
      ],
    },
    {
      name: 'Défense',
      icon: 'defense',
      actions: [
        { label: 'Parfaite', tone: 'good' },
        { label: 'Réussie', tone: 'neutral' },
        { label: 'Ratée', tone: 'bad' },
      ],
      summary: [0, 1],
      columns: [
        total,
        count('Parfaites', 0),
        count('Réussies', 1),
        count('Ratées', 2),
        key(share('% réussite', 0, 1)),
        share('% ratées', 2),
      ],
    },
  ];

  const MESSAGES = {
    opponentRequired: 'Indique le nom de l’adversaire.',
    scoresInvalid: 'Vérifie les scores : sets dans l’ordre, 25 points (15 au 5e), '
      + 'deux points d’écart.',
    scoresIncomplete: 'Renseigne les scores jusqu’à trois sets gagnés.',
    storageUnavailable: 'Stockage indisponible : exporte une sauvegarde avant de fermer.',
    themeNotKept: 'Ce choix d’apparence ne peut pas être gardé : '
      + 'la page reprendra le réglage de l’appareil au prochain chargement.',
  };

  /*
   * Confirmations: the question, the label of the button that does it, and the label
   * of the button that keeps things as they are.
   */
  const CONFIRMATIONS = {
    reopenMatch: {
      message: 'Rouvrir ce match pour modification ?',
      confirm: 'Rouvrir le match',
      cancel: 'Laisser terminé',
    },
    removeMatch: {
      message: 'Supprimer définitivement ce match ?',
      confirm: 'Supprimer le match',
      cancel: 'Garder le match',
    },
    removePlayer: {
      message: 'Retirer ce joueur des futurs matchs ?',
      confirm: 'Retirer le joueur',
      cancel: 'Garder le joueur',
    },
    replaceData: {
      message: 'Remplacer les données actuelles par cette sauvegarde ?',
      confirm: 'Remplacer les données',
      cancel: 'Garder mes données',
    },
    cancelMatch: (opponent) => ({
      message: `Annuler le match contre ${opponent} ? `
        + 'Toutes les actions et les scores de ce match seront supprimés définitivement. '
        + 'Les autres matchs seront conservés.',
      confirm: 'Annuler le match',
      cancel: 'Garder le match',
    }),
  };

  Volley.config = {
    STORAGE_KEY,
    SET_COUNT,
    SETS_TO_WIN,
    SET_TARGET,
    DECIDING_SET_TARGET,
    MIN_LEAD,
    NO_DATA,
    MAX_BACKUP_BYTES,
    SCREENS,
    DEFAULT_ROSTER,
    CATEGORIES,
    MESSAGES,
    CONFIRMATIONS,
  };
})(window.Volley = window.Volley || {});
