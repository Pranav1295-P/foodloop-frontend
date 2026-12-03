// Tiny event store behind toasts and confirm dialogs. Any module can call
// toast.success('...') or await confirm({...}); <FeedbackHost /> renders them.
let state = { toasts: [], dialog: null };
const listeners = new Set();
let nextId = 1;

const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getState = () => state;

export const dismissToast = (id) => set({ toasts: state.toasts.filter((t) => t.id !== id) });

const push = (type, text, title) => {
  // Repeating the same message refreshes it instead of stacking duplicates.
  const rest = state.toasts.filter((t) => t.text !== text);
  set({ toasts: [...rest, { id: nextId++, type, text, title }].slice(-4) });
};

export const toast = {
  success: (text, title) => push('success', text, title),
  error: (text, title) => push('error', text, title),
  info: (text, title) => push('info', text, title)
};

export const confirm = (options) =>
  new Promise((resolve) => {
    set({
      dialog: {
        ...options,
        settle: (answer) => {
          set({ dialog: null });
          resolve(answer);
        }
      }
    });
  });
