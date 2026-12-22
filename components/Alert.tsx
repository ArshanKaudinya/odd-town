export const Alert = ({ children }: { children: string }) => (
  <p className="ot-alert" role="alert">
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="9" fill="currentColor" /><path d="M10 5v6M10 14v.6" stroke="var(--alert-soft)" strokeWidth="2.4" strokeLinecap="round" /></svg>
    <span>{children}</span>
  </p>
);
