/**
 * Helpers shared by every module: HTML escaping, a tiny HTML builder (el), ids, dates.
 * Every attribute value goes through esc; text children must be escaped by the caller.
 */
(function (Volley) {
  const ESCAPES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  const VOID_TAGS = new Set(['input']);
  const TAGS = [
    'section',
    'form',
    'div',
    'h2',
    'h3',
    'p',
    'small',
    'span',
    'b',
    'i',
    'strong',
    'label',
    'button',
    'input',
    'select',
    'option',
    'table',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'th',
    'td',
  ];

  /**
   * @brief Escapes the characters that are special in HTML text and attributes.
   *
   * @param value - any value, null and undefined give an empty string
   * @returns escaped string
   */
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
  }

  function renderAttributes(attributes) {
    return Object.entries(attributes)
      .filter(([, value]) => value !== false && value !== null && value !== undefined)
      .map(([name, value]) => (value === true ? ` ${name}` : ` ${name}="${esc(value)}"`))
      .join('');
  }

  /**
   * @brief Builds one HTML element as a string.
   *
   * @param tag - tag name
   * @param args - optional attributes object (false, null and undefined omit an
   *   attribute, true makes it boolean), then children: strings or arrays of strings
   * @returns HTML string
   */
  function build(tag, args) {
    const [first, ...rest] = args;
    const hasAttributes = first !== null
      && typeof first === 'object'
      && !Array.isArray(first);
    const attributes = hasAttributes ? first : {};
    const children = (hasAttributes ? rest : args)
      .flat()
      .filter((child) => child !== false && child !== null && child !== undefined);
    const opening = `<${tag}${renderAttributes(attributes)}>`;
    return VOID_TAGS.has(tag) ? opening : `${opening}${children.join('')}</${tag}>`;
  }

  const el = {};
  for (const tag of TAGS)
    el[tag] = (...args) => build(tag, args);

  const byId = (id) => document.getElementById(id);

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /**
   * @brief Today's date in the local time zone.
   *
   * @returns "YYYY-MM-DD"
   */
  function today() {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
  }

  Volley.util = { esc, el, byId, uid, today };
})(window.Volley = window.Volley || {});
