import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("look after reels", { minutes: 5 }, internal.upkeep.lookAround);
crons.interval("copy the live town", { minutes: 30 }, internal.town.copies.save);
crons.interval("count who is watching the town", { minutes: 1 }, internal.town.viewers.count);
/** Two minutes before the hour in town, whose clock is half an hour off this one. */
crons.cron("prepare the next chapter of the town", "28 * * * *", internal.town.story.prepare);
export default crons;
