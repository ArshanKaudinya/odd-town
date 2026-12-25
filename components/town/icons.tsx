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
export const LifeIcon = () => <Drawing size={24}><path d="M4 8h16v11.500H4zM9 8V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V8M4 13h6M14 13h6M10 11.500h4v3h-4z" /></Drawing>;
export const HomeIcon = () => <Drawing size={24}><path d="m3 11.500 9-8 9 8M5.500 9.500v11h13v-11M10 20.500V14h4v6.500" /></Drawing>;
export const BodyIcon = () => <Drawing size={24}><circle cx="9" cy="6" r="2.800" /><path d="M9 9v6.500M9 11 5.500 14M9 11l3.500 3M9 15.500 6.500 21M9 15.500l2.500 5.500M19 4v17M16.500 6.500 19 4l2.500 2.500M16.500 18.500 19 21l2.500-2.500" /></Drawing>;
export const PaintIcon = () => <Drawing size={24}><path d="M12 3c3.500 4.200 6 7.300 6 10.700A6 6 0 0 1 6 13.700C6 10.300 8.500 7.200 12 3zM9.500 14.500a2.800 2.800 0 0 0 2.500 2.500" /></Drawing>;
export const HairIcon = () => <Drawing size={24}><path d="M5 12.500C4 6.500 7.500 3 12 3s8 3.500 7 9.500c-1.500-1-2.500-2.500-3-4.500-2.500 1.800-6.500 2-8.500 1.500-.3 1.300-1.200 2.300-2.500 3zM5.500 12c.3 5 2.800 9 6.500 9s6.200-4 6.500-9M9.500 13.500h.01M14.500 13.500h.01M10 17c1.200.8 2.800.8 4 0" /></Drawing>;
export const ShirtIcon = () => <Drawing size={24}><path d="M8.500 4 3 7l2 4.500 2.500-1V20h9v-9.500l2.500 1L21 7l-5.500-3c-.5 1.800-1.800 2.800-3.500 2.800S9 5.800 8.500 4z" /></Drawing>;
export const WalkIcon = () => <Drawing size={24}><circle cx="13.500" cy="4.500" r="2" /><path d="M13 8.500 11.500 14l3.500 3 1 4M11.500 14 9.500 17.500 6 20M13 8.500 9 10l-1.500 3M13 8.500l2.500 3 3 .8" /></Drawing>;
export const FeelIcon = () => <Drawing size={24}><circle cx="12" cy="12" r="9" /><path d="M8 14c.9 1.700 2.300 2.500 4 2.500s3.100-.8 4-2.500M9 9.500h.01M15 9.500h.01" /></Drawing>;
export const SayIcon = () => <Drawing size={24}><path d="M3.500 4.500h17v11.500H11L6.500 20v-4h-3zM8 9h8M8 12h5" /></Drawing>;
export const DiceIcon = () => <Drawing size={24}><path d="M4 4h16v16H4z" /><path strokeWidth="3.2" d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" /></Drawing>;
export const UndoIcon = () => <Drawing size={22}><path d="M7.500 4 3.500 8l4 4M3.500 8h9a5 5 0 0 1 0 10H8" /></Drawing>;
export const Bolt = () => <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden><path d="M8 1 3 9h6l-5 10" /></svg>;
