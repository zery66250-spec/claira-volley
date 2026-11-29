/**
 * Drawn icons, one family: 24 px grid, 2 px round stroke, colored by the text around them.
 * They are decorative (aria-hidden): the label next to them always carries the meaning.
 */
(function (Volley) {
  const PATHS = {
    ball: '<circle cx="12" cy="12" r="9"/>'
      + '<path d="M3.5 9.5c4 0 8 2 11 6M20 8.5c-4 .5-7 3-8 7.5M9 3.3c1 4 .5 8.5-2.5 12.5"/>',
    live: '<circle cx="12" cy="12" r="2.5"/>'
      + '<path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"/>'
      + '<path d="M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
    scores: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/>'
      + '<path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    stats: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/>'
      + '<path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>',
    service: '<path d="M7 17 17 7M8 7h9v9"/>',
    reception: '<path d="M12 4v10M7 10l5 5 5-5M5 20h14"/>',
    block: '<rect x="4" y="5" width="16" height="14" rx="1.5"/>'
      + '<path d="M4 12h16M10 5v7M15 12v7"/>',
    attack: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    defense: '<path d="M12 3 5 6v6c0 4.4 3 7.4 7 9 4-1.6 7-4.6 7-9V6l-7-3z"/>',
    good: '<path d="m5 12 4 4 10-10"/>',
    neutral: '<circle cx="12" cy="12" r="4"/>',
    warn: '<path d="M12 4 3 20h18L12 4zM12 10v4M12 17v.5"/>',
    bad: '<path d="M6 6l12 12M18 6 6 18"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/>'
      + '<path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>'
      + '<path d="M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  };

  /**
   * @brief An inline SVG icon.
   *
   * @param name - key of PATHS
   * @returns SVG string, sized and colored by CSS (class icon)
   */
  function icon(name) {
    const attributes = 'viewBox="0 0 24 24" aria-hidden="true" focusable="false"';
    return `<svg class="icon icon-${name}" ${attributes}>${PATHS[name]}</svg>`;
  }

  Volley.icons = { icon };
})(window.Volley = window.Volley || {});
