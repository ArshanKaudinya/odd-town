import type { User } from "@workos-inc/node";

/** What to call someone. People who signed in with an email code have no name yet. */
export const nameOf = ({ firstName, lastName }: User) => [firstName, lastName].filter(Boolean).join(" ");
export const initialOf = (user: User) => [...(nameOf(user) || user.email)][0]!.toUpperCase();
