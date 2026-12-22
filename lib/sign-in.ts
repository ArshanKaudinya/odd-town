export const signInLink = (returnTo: string) => `/sign-in?${new URLSearchParams({ returnTo })}`;
