import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { ADA, BOB, drawRound, finish, intoTheStudio, readReel, record, setUp, stageOf, thrownAway } from "./site.fixture";

test("deleting everything takes one account's things and nobody else's", async () => {
  const { site, ada, bob, scripted } = await setUp();
  await expect(site.mutation(api.account.removeEverything, {})).rejects.toThrow("Sign in to delete");
  const his = await scripted(bob, BOB);
  await bob.mutation(api.settings.save, { narrator: "aai-hoyt" });
  for (let i = 0; i < 6; i++) await scripted(ada, ADA);
  await ada.mutation(api.settings.save, { narrator: "aai-hoyt" });
  await ada.mutation(api.contact.send, { visitor: ADA, email: "ada@example.com", text: "Bye" });
  vi.setSystemTime(Date.now() + 1000);
  await ada.mutation(api.account.removeEverything, {});
  const [batch] = await site.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect()).filter(({ name }) => name.includes("removeBatch")));
  const args = batch!.args[0] as { owner: string; before: number };
  await site.mutation(internal.account.removeBatch, args);
  expect(await ada.query(api.reels.recent, { visitor: ADA })).toHaveLength(1);
  await site.mutation(internal.account.removeBatch, args);
  expect(await ada.query(api.reels.recent, { visitor: ADA })).toEqual([]);
  expect(await site.run(async (ctx) => [(await ctx.db.query("messages").collect()).length, (await ctx.db.query("settings").collect()).length])).toEqual([0, 1]);
  expect(await readReel(site, his)).not.toBeNull();
});

test("a deleted reel takes its files along and gives up the studio", async () => {
  const { site, ada, scripted } = await setUp();
  const [first, second] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  await intoTheStudio(site, ada, first);
  await intoTheStudio(site, ada, second);
  await record(site, first);
  await drawRound(site, first, 2);
  expect(await stageOf(site, second)).toBe("recording");
  await ada.mutation(api.reels.remove, { visitor: ADA, reelId: first });
  expect(thrownAway()).toHaveLength(4);
  await record(site, second);
  await drawRound(site, second);
  await finish(site, second);
  thrownAway();
  await ada.mutation(api.reels.remove, { visitor: ADA, reelId: second });
  expect(thrownAway()).toEqual([`${second}.jpg`, `${second}.mp4`]);
  expect(await site.run(async (ctx) => [...(await ctx.db.query("chunks").collect()), ...(await ctx.db.query("waiting").collect())])).toEqual([]);
});

test("only its owner can stop or delete a reel", async () => {
  const { site, ada, bob, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  for (const stranger of [site, bob]) {
    await expect(stranger.mutation(api.reels.cancel, { visitor: ADA, reelId })).rejects.toThrow();
    await expect(stranger.mutation(api.reels.remove, { visitor: ADA, reelId })).rejects.toThrow();
  }
  expect(await stageOf(site, reelId)).toBe("reviewing");
});

test("stopping goes back to the script, or to the idea when there is none yet", async () => {
  const { site, ada, scripted } = await setUp();
  const [first, second] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  const cancel = (reelId: typeof first) => ada.mutation(api.reels.cancel, { visitor: ADA, reelId });
  await expect(cancel(first)).rejects.toThrow("Nothing is being made");
  await intoTheStudio(site, ada, first);
  await intoTheStudio(site, ada, second);
  await cancel(second);
  expect(await readReel(site, second)).toMatchObject({ stage: "script", charges: { reel: "owed" } });
  await intoTheStudio(site, ada, second);
  await record(site, first);
  await cancel(first);
  expect(await readReel(site, first)).toMatchObject({ stage: "script", recording: { voice: "take.pcm" }, charges: { reel: "spent" } });
  expect(await stageOf(site, second)).toBe("recording");
  const writing = await ada.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  await cancel(writing);
  expect(await ada.query(api.reels.watch, { visitor: ADA, address: writing })).toMatchObject({ stage: "failed", forOwner: { idea: "Something odd", problem: expect.stringContaining("You stopped this one") } });
  await ada.mutation(api.reels.rewrite, { visitor: ADA, reelId: writing });
  expect(await stageOf(site, writing)).toBe("writing");
});
