/**
 * Confirmations shown in the page, in a native modal dialog: focus is trapped inside,
 * Escape cancels, and the focus returns to the button that opened it.
 */
(function (Volley) {
  const { el, esc } = Volley.util;

  /**
   * @brief Asks the user to confirm an action.
   *
   * @param options - { message, confirm: label of the action button, cancel: label of the
   *   button that keeps things as they are }
   * @returns promise resolved with true when confirmed, false otherwise
   */
  function ask({ message, confirm, cancel }) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      const dialog = document.createElement('dialog');
      dialog.className = 'confirm';
      dialog.setAttribute('role', 'alertdialog');
      dialog.setAttribute('aria-labelledby', 'confirm-message');
      dialog.innerHTML = el.form(
        { method: 'dialog' },
        el.p({ id: 'confirm-message', 'data-dialog-message': '' }, esc(message)),
        el.div(
          { class: 'row' },
          el.button({ value: 'cancel', 'data-dialog-cancel': '' }, esc(cancel)),
          el.button(
            { value: 'confirm', class: 'primary', 'data-dialog-confirm': '' },
            esc(confirm),
          ),
        ),
      );
      dialog.addEventListener('close', () => {
        dialog.remove();
        opener?.focus?.();
        resolve(dialog.returnValue === 'confirm');
      });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  Volley.dialogs = { ask };
})(window.Volley = window.Volley || {});
