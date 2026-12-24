import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("look after reels", { minutes: 5 }, internal.upkeep.lookAround);
export default crons;
