/** Chrome's words when it turns a view transition down because nobody is looking at the tab. */
const HIDDEN = 'Transition was aborted because of invalid state. Document hidden'

/**
 * Keeps quiet about a change of page that the browser made without a
 * transition because the tab was hidden. The page has changed as it should, so
 * there is nothing to report. React leaves this error out by itself, but only
 * in the exact words it knows, and Chrome has since added two to them. Every
 * other error goes on to whoever listens.
 *
 * It runs in the document head, before any other script: the browser tells
 * those who listen for errors in the order they began, so only the first can
 * keep one from the rest.
 */
export const HIDDEN_TRANSITION_SCRIPT = `addEventListener('error',function(e){var r=e.error;if(r&&r.name==='InvalidStateError'&&r.message==='${HIDDEN}'){e.preventDefault();e.stopImmediatePropagation()}})`
