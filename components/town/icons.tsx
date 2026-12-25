/** The drawings on the buttons of the live town. */
import type { ReactNode } from "react";

const Drawing = ({ size, children }: { size: 20 | 22 | 24; children: ReactNode }) => <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>;

export const ActionIcon = () => <Drawing size={24}><path d="M4 10h16v10H4zM4 10l1-5 15 2-.6 3M9 5.700 11 10M14 6.400 16 10" /></Drawing>;
export const PersonIcon = () => <Drawing size={24}><circle cx="12" cy="10" r="3.200" /><path d="M6.500 18.500c.6-3 2.800-4.500 5.500-4.500s4.900 1.500 5.500 4.500M3 7V4.500A1.500 1.500 0 0 1 4.500 3H7M17 3h2.500A1.500 1.500 0 0 1 21 4.500V7M21 17v2.500a1.500 1.500 0 0 1-1.500 1.500H17M7 21H4.500A1.500 1.500 0 0 1 3 19.500V17" /></Drawing>;
export const AroundIcon = () => <Drawing size={24}><path d="M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500" /></Drawing>;
export const CloserIcon = () => <Drawing size={22}><path d="M11 4v14M4 11h14" /></Drawing>;
export const FurtherIcon = () => <Drawing size={22}><path d="M4 11h14" /></Drawing>;
export const SoundIcon = ({ isOn }: { isOn: boolean }) => <Drawing size={24}><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" /><path d={isOn ? "M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" : "m16 9.500 5 5M21 9.500l-5 5"} /></Drawing>;
export const FullIcon = () => <Drawing size={22}><path d="M3 8V3h5M14 3h5v5M19 14v5h-5M8 19H3v-5" /></Drawing>;
export const MapIcon = () => <Drawing size={24}><path d="m3 6 6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500" /></Drawing>;
export const ClockIcon = () => <Drawing size={24}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.500 2" /></Drawing>;
export const TalkIcon = () => <Drawing size={24}><path d="M3.500 4.500h17v11.500H11L6.500 20v-4h-3z" /></Drawing>;
export const BookIcon = () => <Drawing size={24}><path d="M5 3.500h11.500a2.500 2.500 0 0 1 2.500 2.500v14.500H7.500A2.500 2.500 0 0 1 5 18zM9 8h6M9 12h6" /></Drawing>;
export const CloseIcon = () => <Drawing size={22}><path d="m5 5 12 12M17 5 5 17" /></Drawing>;
export const HouseIcon = () => <Drawing size={20}><path d="M2.5 9.5 10 3l7.5 6.5M4.5 8.5V17h11V8.5M10 10v4M8 12h4" /></Drawing>;
export const Bolt = () => <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden><path d="M8 1 3 9h6l-5 10" /></svg>;
