/** Faces for how something is said, in the same line as the other icons. */
import type { Mood } from "@/render/src/story-spec";

const FACES: Readonly<Record<Mood, string>> = {
  happy: "M9 9.500h.01M15 9.500h.01M8 14c.9 1.700 2.300 2.500 4 2.500s3.100-.8 4-2.500",
  calm: "M9 9.500h.01M15 9.500h.01M9 15h6",
  delighted: "M9 9h.01M15 9h.01M7.500 12.800h9c-.3 3-2 4.700-4.500 4.700s-4.200-1.700-4.500-4.700z",
  proud: "M7.700 10.200c.7-1.200 2-1.200 2.700 0M13.600 10.200c.7-1.200 2-1.200 2.700 0M8.500 14.500c1.800 1.600 5.200 1.600 7 0",
  sly: "M7.500 9.800h3M13.500 9.800h3M8.500 15.500c2.600.8 5.400 0 7-2.200",
  shocked: "M8.800 8.500v1.500M15.200 8.500v1.500M12 13.300c1.400 0 2 .9 2 2.100s-.6 2.100-2 2.100-2-.9-2-2.100.6-2.100 2-2.100z",
  worried: "M7.500 8.800 10 7.600M16.500 8.800 14 7.600M9 11h.01M15 11h.01M8.500 16c1.200-1.300 2.300-1.300 3.500 0s2.300 1.300 3.500 0",
  scared: "M8.800 7.800v2.400M15.200 7.800v2.400M8 16.500l1.600-2 1.600 2 1.600-2 1.600 2 1.600-2",
  sad: "M9 10h.01M15 10h.01M8.500 16.500c.8-1.500 2-2.200 3.500-2.200s2.700.7 3.500 2.200",
  angry: "M7.500 8 10.300 9.600M16.500 8l-2.800 1.600M9.300 11.500h.01M14.700 11.500h.01M8.500 16.500c1.800-1.700 5.200-1.700 7 0",
  tired: "M7.500 10.300h3M13.500 10.300h3M12 14.500c.9 0 1.300.5 1.300 1.200S12.900 17 12 17s-1.300-.6-1.300-1.300.4-1.200 1.300-1.200z",
};
export const MoodFace = ({ mood }: { mood: Mood }) => <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d={FACES[mood]} /></svg>;
