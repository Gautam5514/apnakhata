/** Short-lived app-wide UI: toasts and confirmation sheets. */
import { create } from 'zustand';

export const useUi = create(() => ({ toast: null, confirm: null, locked: false, hasPin: false }));

let counter = 0;
export function showToast(message, { actionLabel, onAction, tone = 'success' } = {}) {
  counter += 1;
  useUi.setState({ toast: { id: counter, message, actionLabel, onAction, tone } });
}
export const hideToast = () => useUi.setState({ toast: null });

/**
 * @param {{ title: string, message?: string, confirmLabel: string, danger?: boolean,
 *   requireText?: string }} options
 * @returns {Promise<boolean>}
 */
export function confirmAction(options) {
  return new Promise((resolve) => {
    counter += 1;
    useUi.setState({
      confirm: {
        ...options,
        id: counter,
        resolve: (value) => {
          useUi.setState({ confirm: null });
          resolve(value);
        },
      },
    });
  });
}
