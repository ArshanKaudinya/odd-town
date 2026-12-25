import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("look after reels", { minutes: 5 }, internal.upkeep.lookAround);
crons.interval("copy the live town", { minutes: 30 }, internal.town.copies.save);
crons.interval("count who is watching the town", { minutes: 1 }, internal.town.viewers.count);
crons.interval("go on with the story of the town", { minutes: 1 }, internal.town.story.goOn);
export default crons;
