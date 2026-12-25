import { MOST_COINS, POCKET_MONEY } from "../../../town/src/lives.ts";
import { PAYS_A_SOCK, PAYS_ALL_SOCKS } from "../../../town/src/socks.ts";
import { deed, open, read, type Written } from "../guide.ts";

export const MONEY: readonly Written[] = [
  {
    id: "get-money", question: "How do I get coins?", presses: [open("finds"), deed("withdraw"), deed("busk")],
    answer: `You start with ${POCKET_MONEY}. Secrets pay best, and the golden button at the bottom finds one for you. Errands pay as well, the cash machine by the bank gives out more once an hour, and people pay you for playing the bandstand.`,
    asks: ["money", "get money", "earn money", "make money", "get rich", "how do i get money", "where is the money", "i need money", "i am broke", "i have no money", "i have no coins", "coins", "earn coins", "more coins", "gold", "cash", "bank", "cash machine", "atm", "how to be rich", "free coins", "fastest way to get coins", "rob the bank", "steal money"],
  },
  {
    id: "golden-socks", question: "What are the golden socks?", presses: [open("finds"), read("how-to-walk")],
    answer: `Five of them lie about town every day, and everybody looks for the same five. Walk over one to pick it up. Each pays ${PAYS_A_SOCK} coins, and whoever has all five gets ${PAYS_ALL_SOCKS} more. Your finds tell you roughly where to look, and at midnight they hide again.`,
    asks: ["golden sock", "golden socks", "hidden socks", "where are the socks", "how do i find the socks", "daily socks", "socks today", "what is that shiny sock", "collect socks", "treasure hunt", "something new every day", "all five socks"],
  },
  {
    id: "what-costs", question: "What can I spend coins on?", presses: [open("shop"), deed("ice"), read("can-i-fly")],
    answer: "The shop has wings, a jetpack, rocket skates, water toys, a puppy and more, and whatever you buy there is yours for good. Around town there are ices, pies, lemonade and flowers. The price stands on the button before you press it.",
    asks: ["what are coins for", "what can i buy", "buy something", "spend money", "shop", "shopping", "store", "prices", "how much is an ice", "how much is a pie", "what costs money", "buy a house", "things to buy", "what is money good for", "where can i buy things", "how expensive is it", "open the shop", "buy wings", "buy a jetpack", "water gun", "water pistol", "rocket skates", "jumping boots", "bubble wand", "confetti popper", "pocket fireworks"],
  },
  {
    id: "real-money", question: "Is it real money?", presses: [read("does-it-cost"), read("get-money")],
    answer: "No, and it cannot be turned into any. Coins are only good inside the town, and nobody can buy more of them. The bank would be in trouble otherwise.",
    asks: ["real money", "can i cash out", "buy coins", "buy coins with real money", "in app purchases", "credit card", "is it gambling", "can i lose real money", "withdraw to my account", "microtransactions", "pay for coins", "crypto"],
  },
  {
    id: "bank-is-empty", question: "Why does the bank not pay me?", presses: [deed("busk"), open("errands")],
    answer: "Because you have been there within the last hour. It pays once an hour, and it remembers. Playing the bandstand is worth it again after five minutes.",
    asks: ["come back later", "bank does not work", "cash machine is empty", "the machine gives me nothing", "why can i not take out money", "how often can i take out money", "when can i get money again", "atm not working", "too soon", "it says i was too soon", "bandstand pays nothing", "once an hour"],
  },
  {
    id: "a-little-short", question: "Why can I not buy it?", presses: [read("get-money"), deed("withdraw")],
    answer: "You did not have the coins. Your character finds out at the till, in front of everybody, like the rest of us. Nothing is taken from you, and the bank is not far.",
    asks: ["not enough money", "i can not afford it", "a little short", "too expensive", "i do not have enough coins", "why was i short", "it did not work at the ice cart", "can not pay", "no money for ice cream", "can i borrow money", "debt"],
  },
  {
    id: "lose-coins", question: "Can somebody take my coins?", presses: [read("others-to-mine"), read("get-money")],
    answer: `No. Coins only leave your purse when you spend them. They do not run out by themselves either, though the purse is full at ${MOST_COINS}.`,
    asks: ["can i be robbed", "steal my coins", "somebody stole my money", "lose money", "my coins are gone", "where did my money go", "most coins", "maximum money", "how many coins can i have", "is my money safe", "purse is full"],
  },
  {
    id: "give-coins", question: "Can I give somebody my coins?", presses: [deed("give"), deed("bouquet")],
    answer: "No, coins stay with whoever has them. Buy something with them and give that away instead. Flowers are the usual choice, and a pie is the honest one.",
    asks: ["send money to somebody", "give money", "share my coins", "pay somebody", "lend money", "transfer coins", "give my friend coins", "donate coins", "trade coins", "can i pay kevin"],
  },
  {
    id: "what-are-errands", question: "What are the errands?", presses: [open("errands"), read("get-money")],
    answer: "Small things to do, three at a time, at the bottom of the page. Press one to see how it is done, and often there is a button that helps you along. The coins come by themselves once it is finished, and the next one moves up.",
    asks: ["errands", "errand", "quests", "missions", "tasks", "challenges", "daily quests", "what are the tasks at the bottom", "how do i get the reward", "to do list", "assignments", "goals", "how do i finish an errand", "new quests", "where are my quests"],
  },
  {
    id: "stuck-on-an-errand", question: "I cannot finish an errand. What now?", presses: [open("errands"), open("things"), read("cannot-find-it")],
    answer: "Press it and read the small print, which says where or how. Anything your character has done before counts, too, so some are finished sooner than you expect. There is no hurry: an errand never runs out, and you can leave it and do something else.",
    asks: ["errand does not work", "stuck on an errand", "skip an errand", "skip a quest", "my errand is not counted", "errand too hard", "i did it but it does not count", "quest is broken", "swap an errand", "change the errand", "do errands expire", "no errands left", "all errands done"],
  },
  {
    id: "use-what-i-bought", question: "How do I use what I bought?", presses: [open("shop"), read("can-i-fly"), open("clothes")],
    answer: "Toys get a pink button right over the bar at the bottom, and a key: X squirts, P pops confetti, B blows bubbles and K lights the fireworks. Boots, skates, wings and the jetpack work for as long as you wear them. Put them on or take them off in the shop.",
    asks: ["how do i use the water pistol", "how do i squirt somebody", "soak somebody", "where is my water gun", "how do i blow bubbles", "how do i put on my skates", "take off my wings", "my boots do not work", "i bought something and nothing happens", "use my jetpack", "where are the things i bought", "how do i use fireworks"],
  },
];
