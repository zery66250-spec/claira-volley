/**
 * The only place that talks to the user through blocking browser dialogs.
 */
(function (Volley) {
  const notify = (message) => window.alert(message);
  const ask = (message) => window.confirm(message);

  Volley.dialogs = { notify, ask };
})(window.Volley = window.Volley || {});
