const TYPING = "input, textarea, select, dialog, [inert]";
/** Whether a key is meant for something else than the town. */
export const isTyping = ({ target }: KeyboardEvent) => target instanceof Element && target.closest(TYPING) !== null;
