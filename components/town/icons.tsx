/** The drawings on the buttons of the live town. */
import type { ReactNode } from "react";

const Drawing = ({ size, children }: { size: 20 | 22 | 24; children: ReactNode }) => <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>;

export const ActionIcon = () => <Drawing size={24}><path d="M4 10h16v10H4zM4 10l1-5 15 2-.6 3M9 5.700 11 10M14 6.400 16 10" /></Drawing>;
export const PersonIcon = () => <Drawing size={24}><circle cx="12" cy="10" r="3.200" /><path d="M6.500 18.500c.6-3 2.800-4.500 5.500-4.500s4.900 1.500 5.500 4.500M3 7V4.500A1.500 1.500 0 0 1 4.500 3H7M17 3h2.500A1.500 1.500 0 0 1 21 4.500V7M21 17v2.500a1.500 1.500 0 0 1-1.500 1.500H17M7 21H4.500A1.500 1.500 0 0 1 3 19.500V17" /></Drawing>;
export const AroundIcon = () => <Drawing size={24}><path d="M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500" /></Drawing>;
export const CloserIcon = () => <Drawing size={22}><path d="M11 4v14M4 11h14" /></Drawing>;
export const FurtherIcon = () => <Drawing size={22}><path d="M4 11h14" /></Drawing>;
export const SoundIcon = ({ isOn }: { isOn: boolean }) => <Drawing size={24}><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" /><path d={isOn ? "M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" : "m16 9.500 5 5M21 9.500l-5 5"} /></Drawing>;
export const CameraIcon = () => <Drawing size={24}><path d="M3.500 8h4l1.500-2.500h6L16.500 8h4v11h-17z" /><circle cx="12" cy="13" r="3.200" /></Drawing>;
export const FullIcon = () => <Drawing size={22}><path d="M3 8V3h5M14 3h5v5M19 14v5h-5M8 19H3v-5" /></Drawing>;
export const MapIcon = () => <Drawing size={24}><path d="m3 6 6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500" /></Drawing>;
export const TalkIcon = () => <Drawing size={24}><path d="M3.500 4.500h17v11.500H11L6.500 20v-4h-3z" /></Drawing>;
export const CloseIcon = () => <Drawing size={22}><path d="m5 5 12 12M17 5 5 17" /></Drawing>;
export const LifeIcon = () => <Drawing size={24}><path d="M4 8h16v11.500H4zM9 8V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V8M4 13h6M14 13h6M10 11.500h4v3h-4z" /></Drawing>;
export const DoorIcon = () => <Drawing size={24}><path d="M6 20.500V4h9.500v16.500M3.500 20.500h17M15.500 6 19 7.500v13M12 12.500h.01" /></Drawing>;
export const HomeIcon = () => <Drawing size={24}><path d="m3 11.500 9-8 9 8M5.500 9.500v11h13v-11M10 20.500V14h4v6.500" /></Drawing>;
export const SquareIcon = () => <Drawing size={24}><path d="M4 20.500h16M6 17h12M12 17V9M8.500 9a3.500 3.500 0 0 1 7 0M12 5.500V3.500M6 12c0-1.500 1-2.500 2.500-3M18 12c0-1.500-1-2.500-2.500-3" /></Drawing>;
export const FoldIcon = () => <Drawing size={22}><path d="m5 8 6 6 6-6" /></Drawing>;
export const BodyIcon = () => <Drawing size={24}><circle cx="9" cy="6" r="2.800" /><path d="M9 9v6.500M9 11 5.500 14M9 11l3.500 3M9 15.500 6.500 21M9 15.500l2.500 5.500M19 4v17M16.500 6.500 19 4l2.500 2.500M16.500 18.500 19 21l2.500-2.500" /></Drawing>;
export const PaintIcon = () => <Drawing size={24}><path d="M12 3c3.500 4.200 6 7.300 6 10.700A6 6 0 0 1 6 13.700C6 10.300 8.500 7.200 12 3zM9.500 14.500a2.800 2.800 0 0 0 2.500 2.500" /></Drawing>;
export const HairIcon = () => <Drawing size={24}><path d="M5 12.500C4 6.500 7.500 3 12 3s8 3.500 7 9.500c-1.500-1-2.500-2.500-3-4.500-2.500 1.800-6.500 2-8.500 1.500-.3 1.300-1.200 2.300-2.500 3zM5.500 12c.3 5 2.800 9 6.500 9s6.200-4 6.500-9M9.500 13.500h.01M14.500 13.500h.01M10 17c1.200.8 2.800.8 4 0" /></Drawing>;
export const ShirtIcon = () => <Drawing size={24}><path d="M8.500 4 3 7l2 4.500 2.500-1V20h9v-9.500l2.500 1L21 7l-5.500-3c-.5 1.800-1.800 2.800-3.500 2.800S9 5.800 8.500 4z" /></Drawing>;
export const DiceIcon = () => <Drawing size={24}><path d="M4 4h16v16H4z" /><path strokeWidth="3.2" d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" /></Drawing>;
export const UndoIcon = () => <Drawing size={22}><path d="M7.500 4 3.500 8l4 4M3.500 8h9a5 5 0 0 1 0 10H8" /></Drawing>;
export const Bolt = () => <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden><path d="M8 1 3 9h6l-5 10" /></svg>;
export const DeedsIcon = () => <Drawing size={24}><circle cx="7.5" cy="7.5" r="3.5" /><path d="M14 4h6.500v6.500H14zM4 14h7v6.500H4zM17.300 13.500l1.100 2.300 2.500.3-1.800 1.800.4 2.500-2.200-1.200-2.200 1.200.4-2.500-1.800-1.800 2.500-.3z" /></Drawing>;
export const CoinIcon = () => <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><circle cx="9" cy="9" r="7.8" fill="#ffc53f" stroke="#2b1628" strokeWidth="1.8" /><path d="M11 6.700a3.200 3.200 0 1 0 0 4.600" fill="none" stroke="#2b1628" strokeWidth="1.8" strokeLinecap="round" /></svg>;
export const OthersIcon = () => <Drawing size={22}><path d="M18 9A7.500 7.500 0 0 0 4.500 7M4 3v4.500h4.500M4 13a7.500 7.500 0 0 0 13.500 2M18 19v-4.500h-4.5" /></Drawing>;
export const WalkIcon = () => <Drawing size={24}><circle cx="13" cy="4.500" r="2" /><path d="m7 21 3-6 .500-6L14 12l3 1M10 15l4 2 1 4M10.500 9 7 10.500 6 14" /></Drawing>;
export const SecretIcon = () => <Drawing size={24}><path d="M12 3l2 6.500L20.500 12 14 14.500 12 21l-2-6.500L3.500 12 10 9.500zM19 3v4M17 5h4M5 17v3M3.500 18.500h3" /></Drawing>;
export const FindsIcon = () => <Drawing size={24}><path d="M4 5.500A2.500 2.500 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500zM4 20.500A2.500 2.500 0 0 0 6.500 21H20v-3M12 6.500l1.200 2.500 2.700.300-2 1.900.500 2.700-2.400-1.300-2.400 1.300.500-2.700-2-1.900 2.700-.300z" /></Drawing>;
export const ShopIcon = () => <Drawing size={24}><path d="M4 9.500 5.500 4h13L20 9.500M5.500 11v9.500h13V11M4 9.500a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0zM10 20.500V15h4v5.500" /></Drawing>;
export const UpIcon = () => <Drawing size={22}><path d="M11 18V4M5 10l6-6 6 6" /></Drawing>;
export const DownIcon = () => <Drawing size={22}><path d="M11 4v14M5 12l6 6 6-6" /></Drawing>;
export const TickIcon = () => <Drawing size={20}><path d="m4 10.500 4 4 8-9" /></Drawing>;
/** The glove that waves over whoever needs a hand. */
export const HandIcon = () => <Drawing size={24}><path d="M7.500 20.500v-5L4.500 11.800a1.500 1.500 0 0 1 2.400-1.800l1.600 1.800V5.500a1.500 1.500 0 0 1 3 0V10v-6a1.500 1.500 0 0 1 3 0v6-4.500a1.500 1.500 0 0 1 3 0V14c0 2-.7 3-1.500 4v2.500zM7.500 17.800H16" /></Drawing>;
