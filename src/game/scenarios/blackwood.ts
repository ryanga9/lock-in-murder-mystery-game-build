import "server-only";
import type { Scenario } from "./types";

// THE LAST TOAST AT BLACKWOOD LODGE
// One fixed solution. Every card is a true fact; the culprit's only lies are
// spoken ones. This file is server-only: nothing here reaches a browser except
// through src/game/view.ts.

const DEAL_8: Record<string, string[]> = {
  marlowe: ["cufflink", "drops-label", "toast-notes"],
  remy: ["road-log", "butterscotch", "jules-piano"],
  crane: ["wax", "wren-typed", "kit-keys"],
  sasha: ["kit-crank", "jules-letter", "porch-pipe"],
  pike: ["cloakroom", "wren-notebook", "library-lamp"],
  wren: ["radio-power", "desk-candle", "sasha-threat"],
  jules: ["bell", "photo", "pike-note"],
  kit: ["till", "ledger", "kit-window"],
};

// Characters nine to fourteen each bring three cards into play: a true fact
// that points at them, the fact that clears them, and one extra.
const LATE_ARRIVALS: { id: string; suspicion: string; alibi: string; extra: string }[] = [
  { id: "marsh", suspicion: "marsh-will", alibi: "marsh-latch", extra: "candle-box" },
  { id: "bellamy", suspicion: "bellamy-contract", alibi: "bellamy-cellar", extra: "remy-bills" },
  { id: "grey", suspicion: "grey-notice", alibi: "grey-shutter", extra: "bag-wax" },
  { id: "vale", suspicion: "vale-tincture", alibi: "vale-photos", extra: "bottle-clean" },
  { id: "ferris", suspicion: "ferris-audit", alibi: "ferris-lift", extra: "bank-letter" },
  { id: "ashby", suspicion: "ashby-allowance", alibi: "ashby-darkroom", extra: "remy-will" },
];

/**
 * Deals for 9–14 players, built on the eight-player deal. Nobody holds the
 * cards about themselves: with one late arrival they trade two cards with the
 * table; with more, each holds the next one's pair, in a ring.
 */
function largeTableDeals(): Record<number, Record<string, string[]>> {
  const deals: Record<number, Record<string, string[]>> = {};
  for (let n = 9; n <= 14; n++) {
    const late = LATE_ARRIVALS.slice(0, n - 8);
    const deal: Record<string, string[]> = {};
    for (const [id, cards] of Object.entries(DEAL_8)) deal[id] = cards.slice();
    if (late.length === 1) {
      const [x] = late;
      deal.crane = deal.crane.map((c) => (c === "kit-keys" ? x.alibi : c));
      deal.sasha = deal.sasha.map((c) => (c === "jules-letter" ? x.suspicion : c));
      deal[x.id] = ["kit-keys", "jules-letter", x.extra];
    } else {
      late.forEach((x, i) => {
        const next = late[(i + 1) % late.length];
        deal[x.id] = [next.suspicion, next.alibi, x.extra];
      });
    }
    deals[n] = deal;
  }
  return deals;
}

export const blackwood: Scenario = {
  id: "blackwood",
  title: "The Last Toast at Blackwood Lodge",
  teaser:
    "A storm shuts the only road out. The lodge owner is found dead before his ten o'clock toast. Everyone at the reunion had something to hide.",
  spoilerNote:
    "This case has one solution. Anyone who has already seen the reveal knows the answer, so play it with people who haven't.",
  minPlayers: 5,
  maxPlayers: 14,
  victim: "Augustus “Gus” Blackwood",
  accusationPrompt: "Who dosed the glass?",
  opening: [
    "The storm took the bridge at eight o'clock. Nobody is leaving Blackwood Lodge tonight, and nobody new is arriving.",
    "Augustus “Gus” Blackwood, the lodge's owner, had gathered his old circle for the Founders' Supper and promised “an announcement worth the trip” at the ten o'clock toast.",
    "He never made it. At 10:05 Gus was found in his study armchair, peaceful and quite dead, his toast glass empty beside him. Someone had slipped sleeping drops into his plum brandy: far more than his heart could take.",
  ],
  timeline: [
    { time: "8:00", text: "The bridge washes out. The phones are dead; only the front-desk radio still reaches the county road crew." },
    { time: "9:05", text: "The Founders' photograph is taken in the Great Hall. Everyone is in it." },
    { time: "9:15", text: "In his study, Gus breaks the seal on a fresh bottle, pours his toast glass and leaves it on the desk. A banging storm shutter calls him upstairs. The study stays unlocked." },
    { time: "9:20", text: "The lights go out." },
    { time: "9:30", text: "The generator catches. The lights come back." },
    { time: "9:40", text: "Gus returns to the study and locks himself in to rehearse his speech." },
    { time: "10:05", text: "The door is forced. Gus is dead in his armchair." },
  ],
  keyQuestion:
    "The only way to the study is the east corridor off the Great Hall. The Brill twins, two village teenagers hired to wait tables, were laying the toast table there, and they swear nobody set foot in that corridor while the lights were on. When the lights failed they ran down to the cellar for lanterns. So the glass was dosed in the dark, between 9:20 and 9:30. Where were you when the lights went out?",

  characters: [
    {
      id: "marlowe",
      name: "Marlowe Finch",
      role: "Lodge Manager",
      sigil: "MF",
      intro: "Has run the front desk for eleven years: the keys, the bookings, the radio. Knows where everything in the lodge is kept.",
      statement: "I was at the front desk right through the blackout, minding the radio for the road crew. I never left my chair.",
      truth: "You were at the front desk when the lights went out. The radio died with them, so you lit a candle and waited for the generator.",
      secret: "You have quietly been looking for another job. Eleven years of Gus's temper is enough, and you would rather nobody at this reunion knew.",
      advice: "Your statement is on the record. If someone pokes at it, explain it calmly.",
    },
    {
      id: "remy",
      name: "Remy Blackwood",
      role: "Gus's Heir",
      sigil: "RB",
      intro: "Gus's only living relative, back at the lodge for the first time in ten years. Charming, broke, and next in line to inherit.",
      statement: "I was in the lounge by the fire, alone. Once the lights went I didn't move an inch.",
      truth: "You were in the lounge, but you did not sit still. In the dark you forced the bar till and pocketed the cash.",
      secret: "You owe money to people who don't send a second reminder. At 8:40 you were in Gus's study asking for a loan. He said no, there was a tussle of sleeves, and you left one cufflink short.",
      advice: "Owning up to the till is embarrassing, but it puts you at the far end of the lodge at the one moment that matters. Decide when to come clean.",
    },
    {
      id: "crane",
      name: "Dr. Avery Crane",
      role: "Gus's Physician",
      sigil: "AC",
      intro: "Gus's doctor and friend of thirty years. It was Dr. Crane who confirmed what was in the glass.",
      statement: "I was in the library, writing letters by the oil lamp. I stayed put until the lights came back.",
      truth: "Exactly as you said: at the library desk, writing by lamplight, the whole blackout.",
      secret: "The sleeping drops are yours. Your medical bag has been checked into the cloakroom since 6:10 and you have not touched it. You have also known for months that Gus's heart was failing; he swore you to silence.",
      advice: "People will ask about the drops. Don't dodge it. Your bag was locked away all evening, so ask who could get into that cloakroom.",
    },
    {
      id: "sasha",
      name: "Sasha Varga",
      role: "Head Chef",
      sigil: "SV",
      intro: "Has cooked every Founders' Supper for twenty years. Carried the sealed brandy bottle up to the study at 8:30.",
      statement: "I was in the kitchen, at the stove. The butterscotch for the toast can't be left for a second.",
      truth: "You never left the stove. At about 9:24 you pulled the bell-cord to the front desk three times to ask for candles. Nobody answered, so you carried on by the glow of the burner.",
      secret: "At 8:50 you and Gus had a blazing row. You told him you were leaving to open your own place; he refused to release you from your contract. You shouted something you now regret.",
      advice: "Your unanswered bell matters more than you think. Say when you rang, and ask who should have picked up.",
    },
    {
      id: "pike",
      name: "Captain Rowan Pike",
      role: "Gus's Former Partner",
      sigil: "RP",
      intro: "Built the lodge with Gus forty years ago, then sold his half for a song. Now runs fishing charters and old grudges.",
      statement: "I was out on the covered porch with my pipe, watching the storm. I stayed there until the lights came back.",
      truth: "Exactly as you said: on the porch with your pipe. Through the library window you could see the doctor's lamp the whole time.",
      secret: "You came here to get your half of the lodge back. At supper Gus refused, and you told him you'd leave with what was yours one way or another.",
      advice: "You make a fine suspect, so get ahead of it: admit the grudge, then say what you saw from the porch.",
    },
    {
      id: "wren",
      name: "Wren Halloway",
      role: "Travel Writer",
      sigil: "WH",
      intro: "Here to write up the lodge for a magazine. Asks a great many questions for a travel writer.",
      statement: "I was in the writing nook on the west gallery, at the typewriter. I kept typing in the dark. Badly.",
      truth: "Exactly as you said: you typed blind through the whole blackout.",
      secret: "You are not here for the scenery. You are digging into how Gus squeezed his partner out of the lodge forty years ago. He refused to be interviewed, and you meant to corner him at the toast.",
      advice: "Your notebook reads badly out of context. Explain what the story really was, and point to the page in the typewriter.",
    },
    {
      id: "jules",
      name: "Jules Laurent",
      role: "Pianist",
      sigil: "JL",
      intro: "Played the lodge's opening night forty years ago and very nearly married its owner. Invited back to play for the toast.",
      statement: "I was at the piano in the music room. When the lights went I kept playing. It seemed kinder than silence.",
      truth: "Exactly as you said: one long waltz in the dark, start to finish.",
      secret: "This morning you asked Gus for money. The concert halls stopped calling years ago. He answered with a cold little letter, which you tried to burn.",
      advice: "If the letter comes up, own it. Then ask who could hear the piano, because it never stopped.",
    },
    {
      id: "kit",
      name: "Kit Okafor",
      role: "Groundskeeper",
      sigil: "KO",
      intro: "Keeps the grounds, the boats and the lodge's temperamental generator.",
      statement: "I was out in the generator shed, cranking the old engine back to life. Ten minutes of cranking, start to finish.",
      truth: "Exactly as you said: at the crank in the generator shed for the whole blackout. From there you can see the study window.",
      secret: "The blackout lasted ten minutes because of you. You sold the generator's starter motor in the spring and never told Gus, so now it has to be cranked by hand.",
      advice: "Your keys make you look bad. Explain the crank, then tell the table what you saw in the study window.",
    },
    {
      id: "marsh",
      name: "Ellis Marsh",
      role: "Family Lawyer",
      sigil: "EM",
      intro: "Has handled the Blackwood family's legal affairs for two decades. Arrived with a briefcase and left it nowhere all evening.",
      statement: "I was in the card room with my papers. The latch stuck when the damp got in, and I was shut in there until someone let me out.",
      truth: "Exactly as you said: the card-room latch jammed and you were stuck inside, calling through the door, until 9:45.",
      secret: "You drew up a new will for Gus to sign tonight. It moves the lodge into a trust with you as the only trustee. He had not signed it, and you had not told Remy.",
      advice: "The will in your briefcase looks terrible. Explain that Gus asked for it, then point at the door that would not open.",
    },
    {
      id: "bellamy",
      name: "Nico Bellamy",
      role: "Resort Developer",
      sigil: "NB",
      intro: "Owns three resorts down the valley and has been trying to buy a fourth, this one, for years. Nobody is sure who invited Bellamy.",
      statement: "I was down in the wine cellar choosing something better than plum brandy. The twins found me there when the lights went.",
      truth: "Exactly as you said: in the cellar among the wine racks, with the Brill twins beside you for the whole blackout.",
      secret: "You came with a purchase contract in your coat. Gus laughed at it. You have also quietly offered the chef a kitchen of their own to walk out.",
      advice: "You wanted the lodge, not a funeral. Admit the offer, then remind the table who was standing next to you in the cellar.",
    },
    {
      id: "grey",
      name: "Hollis Grey",
      role: "Night Porter",
      sigil: "HG",
      intro: "Carries the bags, banks the fires and knows every creaking stair. Has been unusually quiet tonight.",
      statement: "I was up on the top landing with Mr. Blackwood, holding that storm shutter while he tied it down. In the dark it took the two of us the whole ten minutes.",
      truth: "Exactly as you said: on the top landing with Gus, wrestling the shutter closed in the dark. You came down a little after he did.",
      secret: "Gus sacked you this morning. Tonight was to be your last shift, and you had not told a soul.",
      advice: "The dismissal notice gives you a motive, so say it first. Then describe the shutter: it took two pairs of hands.",
    },
    {
      id: "vale",
      name: "Professor Indra Vale",
      role: "Botanist",
      sigil: "IV",
      intro: "An old friend of Gus's who winters at the lodge to tend its conservatory. Knows a great deal about plants that help people sleep.",
      statement: "I was in the conservatory photographing the night-blooming cereus. It opens one night a year, and I was not going to miss it for a power cut.",
      truth: "Exactly as you said: in the conservatory, taking a photograph of the flower every two minutes by flash.",
      secret: "You brew your own sleeping tincture from valerian and carry it everywhere. Gus used to tease you about it. Tonight it is not funny.",
      advice: "Yes, you know how to make someone sleep. Say so plainly, then show the photographs.",
    },
    {
      id: "ferris",
      name: "Morgan Ferris",
      role: "Gus's Accountant",
      sigil: "MO",
      intro: "Comes up from the city once a year to sign off the lodge's accounts. Has pronounced them in good order six years running.",
      statement: "I was stuck in the lift. It stopped between floors the moment the power failed and did not move until the generator came on.",
      truth: "Exactly as you said: trapped in the cage lift between floors for the whole blackout.",
      secret: "You never actually checked the lodge's books. You signed whatever the front desk sent you and billed Gus for a full audit, every year.",
      advice: "Lazy is not the same as guilty. Admit you never looked closely, and ask who prepared the books you signed.",
    },
    {
      id: "ashby",
      name: "Robin Ashby",
      role: "Gus's Godchild",
      sigil: "RA",
      intro: "Gus's godchild and the lodge's unofficial photographer. Took tonight's Founders' photograph.",
      statement: "I was in the darkroom under the stairs, developing the Founders' photograph. You can't open that door halfway through.",
      truth: "Exactly as you said: in the darkroom, timing the print through its baths, start to finish of the blackout.",
      secret: "Gus has paid you an allowance since you were sixteen. This afternoon he told you it ends at the new year, and you said something sharp about what happens when he is gone.",
      advice: "If the allowance comes up, own it. Then point out that tonight's photograph came out perfectly.",
    },
  ],

  cards: {
    // ── Lines of evidence against the culprit ───────────────────────────────
    "road-log": {
      id: "road-log",
      title: "The road crew's log",
      kind: "record",
      text: "Read back over the air by the county road crew: “9:20, lost Blackwood Lodge. 9:30, their signal is back. Hailed the lodge four times. No answer until 9:34.”",
      lead: "Ask Marlowe what the road crew said in the first minutes after the lights came back.",
    },
    "radio-power": {
      id: "radio-power",
      title: "The front-desk radio",
      kind: "object",
      text: "The radio set at the front desk has no batteries. It is wired straight into the lodge mains. When the lights went out, the radio went with them.",
      lead: "Ask Marlowe how the radio behaved when the lights went out.",
    },
    bell: {
      id: "bell",
      title: "The call board",
      kind: "object",
      text: "The call board at the front desk: the KITCHEN tag is flipped down. The kitchen rang for the desk tonight and nobody reset the tag. A tag is reset by hand the moment a call is answered.",
      lead: "Ask Sasha whether the kitchen rang the front desk tonight, and when.",
    },
    wax: {
      id: "wax",
      title: "Wax on the study desk",
      kind: "object",
      text: "Fresh candle wax, dripped on the study desk right beside where the glass stood. Whoever dosed it carried a candle. Every candle in the lodge is kept in one place: the emergency box under the front desk.",
      lead: "Ask the table: who had a candle during the blackout, and where did it come from?",
    },
    cloakroom: {
      id: "cloakroom",
      title: "The cloakroom register",
      kind: "record",
      text: "Cloakroom register: “Dr. Crane, one medical bag, checked 6:10 pm, tag 14.” The cloakroom is kept locked. Its key hangs on a hook behind the front desk.",
      lead: "Ask Dr. Crane where the medical bag has been all evening.",
    },
    "toast-notes": {
      id: "toast-notes",
      title: "Gus's toast notes",
      kind: "record",
      text: "Folded in Gus's breast pocket, the notes for his announcement: “Tonight I name the person who has been stealing from this lodge for six years. The proof is in my safe.”",
      lead: "Ask the table: who has been around this lodge for the last six years?",
    },
    ledger: {
      id: "ledger",
      title: "The books in the safe",
      kind: "record",
      text: "In Gus's safe: a second set of account books. Six years of money quietly shaved off the lodge's takings. The neat, slanted hand is the same one that fills eleven years of the lodge's guest register.",
      lead: "Ask the table: who has been at this lodge for eleven years?",
    },

    // ── What clears the innocent ────────────────────────────────────────────
    photo: {
      id: "photo",
      title: "The Founders' photograph",
      kind: "object",
      text: "Tonight's Founders' photograph, taken at 9:05 and still drying on the mantel. Remy's left shirt cuff hangs open. The cufflink was already gone ten minutes before Gus poured the glass.",
      lead: "Ask Remy when they last had both cufflinks.",
    },
    till: {
      id: "till",
      title: "The lounge till",
      kind: "object",
      text: "The bar till in the lounge has been forced: drawer bent, cash gone. Its wind-up time-stamp punched a last line as the drawer sprang open: 9:24. The lounge is in the west wing, the full length of the lodge from the study.",
      lead: "Ask Remy what happened at the lounge bar during the blackout.",
    },
    butterscotch: {
      id: "butterscotch",
      title: "The butterscotch",
      kind: "object",
      text: "On the kitchen stove at 9:35: a pan of Founders' butterscotch, flawless. The recipe pinned above it reads, “Stir without stopping for 25 minutes. Leave it for one and it scorches.” The kitchen timer was set at 9:10.",
      lead: "Ask Sasha what was on the stove while the lights were out.",
    },
    "library-lamp": {
      id: "library-lamp",
      title: "Seen from the porch",
      kind: "witness",
      text: "Seen from the porch, straight through the library window: all through the blackout Dr. Crane sat writing by an oil lamp and never once left the desk.",
      lead: "Ask Dr. Crane what they were doing in the library when the lights went out.",
    },
    "porch-pipe": {
      id: "porch-pipe",
      title: "Seen from the kitchen",
      kind: "witness",
      text: "Seen through the kitchen window: a pipe glowed on the covered porch from the first minute of the blackout to the last. Only Captain Pike smokes a pipe.",
      lead: "Ask Captain Pike where they stood while the lights were out.",
    },

    // ── True facts that point the wrong way ─────────────────────────────────
    cufflink: {
      id: "cufflink",
      title: "A gold cufflink",
      kind: "object",
      text: "A gold cufflink engraved “R.B.”, found on the carpet under Gus's study desk.",
      lead: "Ask Remy how a cufflink ended up under Gus's desk.",
    },
    "drops-label": {
      id: "drops-label",
      title: "The empty vial",
      kind: "object",
      text: "An empty vial of sleeping drops, tucked behind the study curtain. The label reads, “Dispensed by Dr. A. Crane.”",
      lead: "Ask Dr. Crane whose sleeping drops ended up in the glass.",
    },
    "desk-candle": {
      id: "desk-candle",
      title: "The light at the front desk",
      kind: "witness",
      text: "The Brill twins: a candle was burning on the front desk a minute into the blackout, and it was still burning there when they came back up. They could not say whether anyone sat behind it.",
      lead: "Ask Marlowe what they did for light at the front desk during the blackout.",
    },
    "sasha-threat": {
      id: "sasha-threat",
      title: "A row in the kitchen",
      kind: "witness",
      text: "Overheard at 8:50 through the kitchen door, Sasha Varga shouting at Gus: “Twenty years I gave this place! You will be sorry before this night is over!”",
      lead: "Ask Sasha what the shouting in the kitchen at 8:50 was about.",
    },
    "pike-note": {
      id: "pike-note",
      title: "Gus's desk diary",
      kind: "record",
      text: "Gus's desk diary, today's page: “Pike wants his half back. Tell him tonight: the answer is NO, and it is final.”",
      lead: "Ask Captain Pike what Gus told them at supper.",
    },

    // ── Additional characters (6–8 players) ─────────────────────────────────
    "wren-notebook": {
      id: "wren-notebook",
      title: "The writer's notebook",
      kind: "record",
      text: "Wren Halloway's notebook, left open in the writing nook: “Blackwood still won't talk. Fine. One way or another, his story ends tonight.”",
      lead: "Ask Wren what “his story ends tonight” was supposed to mean.",
    },
    "wren-typed": {
      id: "wren-typed",
      title: "The page in the typewriter",
      kind: "object",
      text: "The page still in the writing-nook typewriter: a tidy paragraph, then “LIGHTS OUT 9:20”, then fourteen lines of gibberish with every letter one key off, then “LIGHTS BACK” and tidy typing again.",
      lead: "Ask Wren what they were typing when the lights went out.",
    },
    "jules-letter": {
      id: "jules-letter",
      title: "A half-burned letter",
      kind: "record",
      text: "Half burned in the music-room fireplace, in Gus's hand: “Jules, what we had ended long ago. Do not ask me again. Make a scene tonight and you will regret it. G.”",
      lead: "Ask Jules what they asked Gus for this morning.",
    },
    "jules-piano": {
      id: "jules-piano",
      title: "The waltz in the dark",
      kind: "witness",
      text: "The piano in the music room played straight through the blackout: one long waltz without a gap longer than a breath. The Brill twins heard every bar from the cellar.",
      lead: "Ask Jules what they played while the lights were out.",
    },
    "kit-keys": {
      id: "kit-keys",
      title: "The groundskeeper's keys",
      kind: "object",
      text: "Kit Okafor's key ring carries a master key. It opens every door in the lodge, the study and the cloakroom included.",
      lead: "Ask Kit which doors that key ring opens.",
    },
    "kit-crank": {
      id: "kit-crank",
      title: "The generator crank",
      kind: "object",
      text: "The generator's starter motor is missing. Restarting it means turning the hand crank without a pause until the engine catches; stop, and you start over. It caught at 9:30, ten minutes after the lights failed.",
      lead: "Ask Kit how the generator gets started these days.",
    },
    "kit-window": {
      id: "kit-window",
      title: "Seen from the generator shed",
      kind: "witness",
      text: "Seen from the generator shed, which looks onto the study window: about halfway through the blackout a single candle flame moved about inside the study, then went away.",
      lead: "Ask the table: who had a candle during the blackout?",
    },

    // ── Further characters (9–14 players) ───────────────────────────────────
    "marsh-will": {
      id: "marsh-will",
      title: "The unsigned will",
      kind: "record",
      text: "In Ellis Marsh's briefcase: a new will for Gus, unsigned, placing the lodge in a “Blackwood Trust” with Ellis Marsh as its only trustee.",
      lead: "Ask Ellis Marsh what Gus was supposed to sign tonight.",
    },
    "marsh-latch": {
      id: "marsh-latch",
      title: "The card-room door",
      kind: "object",
      text: "The card-room latch jams from the inside when the damp gets in. It took a shoulder to free Ellis Marsh at 9:45, and the scratches on the inside of the door are fresh.",
      lead: "Ask Ellis Marsh how they got out of the card room.",
    },
    "bellamy-contract": {
      id: "bellamy-contract",
      title: "A contract of sale",
      kind: "record",
      text: "In Nico Bellamy's coat: a contract to buy Blackwood Lodge, signed by Bellamy, Gus's line blank. Pencilled in the margin: “He can't hold out forever.”",
      lead: "Ask Nico Bellamy what Gus said to the offer.",
    },
    "bellamy-cellar": {
      id: "bellamy-cellar",
      title: "Found in the cellar",
      kind: "witness",
      text: "The Brill twins: when they reached the cellar, Nico Bellamy was already there among the wine racks. The three of them stood round Bellamy's lighter until the lights came back.",
      lead: "Ask Nico Bellamy who was with them while the lights were out.",
    },
    "grey-notice": {
      id: "grey-notice",
      title: "A dismissal notice",
      kind: "record",
      text: "In the porter's lodge, signed by Gus this morning: “Hollis Grey. Employment ends with tonight's shift.”",
      lead: "Ask Hollis Grey what Gus told them this morning.",
    },
    "grey-shutter": {
      id: "grey-shutter",
      title: "The storm shutter",
      kind: "object",
      text: "The shutter on the top landing is lashed shut with a porter's luggage strap, and there are two sets of wet handprints on the sill. Closing it against that wind was a job for two people.",
      lead: "Ask Hollis Grey who helped Gus with the shutter.",
    },
    "vale-tincture": {
      id: "vale-tincture",
      title: "The botanist's case",
      kind: "object",
      text: "Professor Vale's travelling case: dried valerian root, a small glass dropper, and a handwritten recipe headed “For deep sleep.”",
      lead: "Ask Professor Vale what is in the travelling case.",
    },
    "vale-photos": {
      id: "vale-photos",
      title: "Seven photographs",
      kind: "object",
      text: "From the conservatory: seven flash photographs of the night-blooming cereus opening, numbered and timed in pencil, one every two minutes from 9:18 to 9:30. Vale's own hand steadies the stem in each.",
      lead: "Ask Professor Vale what was worth photographing in the dark.",
    },
    "ferris-audit": {
      id: "ferris-audit",
      title: "Six clean audits",
      kind: "record",
      text: "The lodge's audit certificates for the last six years, each signed by Morgan Ferris: “Accounts examined and found in good order.”",
      lead: "Ask Morgan Ferris how closely they checked the lodge's books.",
    },
    "ferris-lift": {
      id: "ferris-lift",
      title: "The cage lift",
      kind: "object",
      text: "The lodge's old cage lift stopped between floors when the power failed, with Morgan Ferris inside. Its gate cannot be opened from within. It started again with the generator at 9:30.",
      lead: "Ask Morgan Ferris where the lift stopped.",
    },
    "ashby-allowance": {
      id: "ashby-allowance",
      title: "An afternoon quarrel",
      kind: "witness",
      text: "Overheard this afternoon on the terrace, Robin Ashby to Gus: “So the allowance just stops? And what do I get when you're gone, a photograph?”",
      lead: "Ask Robin Ashby what the quarrel on the terrace was about.",
    },
    "ashby-darkroom": {
      id: "ashby-darkroom",
      title: "The darkroom chart",
      kind: "record",
      text: "The darkroom timing chart for tonight's photograph, filled in every ninety seconds from 9:10 to 9:35 in Robin Ashby's hand. Open the darkroom door mid-way and the print fogs. Tonight's is flawless.",
      lead: "Ask Robin Ashby how long a print takes to develop.",
    },
    "candle-box": {
      id: "candle-box",
      title: "The candle box",
      kind: "object",
      text: "The emergency candle box under the front desk. The slip on the lid says 12. There are 10 inside. One is burning on the desk. One is nowhere to be found.",
      lead: "Ask Marlowe how many candles were lit at the front desk.",
    },
    "remy-bills": {
      id: "remy-bills",
      title: "The heir's overcoat",
      kind: "object",
      text: "Remy's overcoat, over a chair in the lounge: an inside pocket stuffed with small bills, still in a Blackwood Lodge bar band.",
      lead: "Ask Remy where the money in the overcoat came from.",
    },
    "bag-wax": {
      id: "bag-wax",
      title: "The doctor's bag",
      kind: "object",
      text: "Dr. Crane's medical bag, on its shelf in the locked cloakroom: one buckle undone, and a fresh drip of candle wax on the leather.",
      lead: "Ask Dr. Crane whether anyone else has touched the medical bag.",
    },
    "bottle-clean": {
      id: "bottle-clean",
      title: "The brandy bottle",
      kind: "object",
      text: "Dr. Crane tested what was left in the bottle on Gus's desk: brandy and nothing else. The drops went into the glass after it was poured, not into the bottle.",
      lead: "Ask Sasha who handled the bottle before Gus broke the seal.",
    },
    "bank-letter": {
      id: "bank-letter",
      title: "A letter to the bank",
      kind: "record",
      text: "In Gus's out-tray, sealed but not yet posted: “Please freeze the lodge's operating account first thing Monday. Tell no one who works here.”",
      lead: "Ask the table: who at the lodge handles its money day to day?",
    },
    "remy-will": {
      id: "remy-will",
      title: "The will in the drawer",
      kind: "record",
      text: "Gus's current will, in his desk drawer: everything to “my heir, Remy Blackwood.” It is dated ten years ago and has never been changed.",
      lead: "Ask Remy what they stand to inherit.",
    },
  },

  // Every core card (the first fifteen above) is dealt at every player count.
  // Nobody holds a card whose main job is to clear themselves. The culprit
  // holds no line of proof, and the one card that seems to back the culprit's
  // alibi (desk-candle) always sits with an investigator.
  deals: {
    5: {
      marlowe: ["cufflink", "drops-label", "toast-notes"],
      remy: ["bell", "road-log", "butterscotch"],
      crane: ["till", "wax", "radio-power"],
      sasha: ["photo", "ledger", "porch-pipe"],
      pike: ["cloakroom", "desk-candle", "library-lamp"],
    },
    6: {
      marlowe: ["cufflink", "drops-label", "toast-notes"],
      remy: ["bell", "road-log", "butterscotch"],
      crane: ["till", "wax", "wren-typed"],
      sasha: ["photo", "ledger", "porch-pipe"],
      pike: ["cloakroom", "wren-notebook", "library-lamp"],
      wren: ["radio-power", "desk-candle", "sasha-threat"],
    },
    7: {
      marlowe: ["cufflink", "drops-label", "toast-notes"],
      remy: ["road-log", "butterscotch", "jules-piano"],
      crane: ["till", "wax", "wren-typed"],
      sasha: ["jules-letter", "ledger", "porch-pipe"],
      pike: ["cloakroom", "wren-notebook", "library-lamp"],
      wren: ["radio-power", "desk-candle", "sasha-threat"],
      jules: ["bell", "photo", "pike-note"],
    },
    8: DEAL_8,
    ...largeTableDeals(),
  },

  narration: {
    lobby: [
      "Welcome to Blackwood Lodge.",
      "Tonight, one of you has done something terrible, and the rest of you have one evening to work out who.",
      "Everyone needs their own phone. When the whole party has arrived, the host will start the game.",
    ],
    briefing: [
      "The storm took the bridge at eight o'clock. Nobody is leaving Blackwood Lodge tonight.",
      "Augustus Blackwood, Gus to his friends, promised an announcement worth the trip at the ten o'clock toast.",
      "He never made it. At five past ten, Gus was found in his study armchair, peaceful, and quite dead. Someone had slipped sleeping drops into his plum brandy.",
      "The glass was dosed while the lights were out, between nine twenty and nine thirty. One of you did it.",
      "Now, quietly. Read the case on your screen. Then open your secret card. Keep it to yourself.",
      "When you know who you are, and what you are hiding, tap Ready.",
    ],
    interviews: [
      "Phones down. Eyes up.",
      "Go around the table. Introduce yourself in character, and say where you were when the lights went out.",
      "Then question each other. Innocent guests must tell the truth about what they saw, though they may be shy about their own secrets.",
      "The culprit may lie about anything. Listen for the story that does not fit.",
    ],
    evidence: [
      "Time for evidence.",
      "Each of you holds three true facts. Choose one, and seal it in an envelope for the Evidence Board.",
      "Choose carefully. You only get one.",
    ],
    seal: [
      "The envelopes are sealed. Everyone, look at your screen.",
      "Tap one envelope, or pass. Every phone looks the same, so nobody can tell what your tap does.",
      "Somebody at this table is about to burn an envelope.",
    ],
    discussion: [
      "The Evidence Board is open.",
      "Read it together. Something may have been burned. Ask yourselves who would want it gone.",
      "Agree on a suspect if you can. The vote is next.",
    ],
    vote: [
      "Silence, please. It is time to accuse.",
      "Who dosed the glass? Vote in secret. You cannot vote for yourself, and your vote locks the moment you cast it.",
    ],
    runoff: ["The table is split. It is a tie.", "Vote again, between the tied suspects only. Another tie, and the culprit walks free."],
    revealCaught: ["The table has spoken. And the table was right.", "{culprit}, played by {player}, dosed the glass."],
    revealEscaped: [
      "The table has spoken. And the table was wrong.",
      "The real culprit was {culprit}, played by {player}, who walks out of Blackwood Lodge a free soul.",
    ],
  },
  culpritBrief: {
    truth:
      "You did it. For six years you have skimmed from the lodge's accounts. Gus found your second set of books, locked them in his safe and meant to name you at the toast. When the lights went out you lit two candles, left one burning on the front desk, took the sleeping drops from Dr. Crane's bag in the cloakroom, and dosed the glass in the study. You were back at the radio by 9:34.",
    dangers:
      "What can sink you: the radio (it died with the lights, and you were slow to answer when it came back), the kitchen bell you never answered, candle wax in the study, the cloakroom key behind your desk, and the books in Gus's safe. You don't know who holds which.",
    advice:
      "Your statement is on the record, so stand by it. Give the table a better story: a cufflink under the desk, a vial with the doctor's name on it, a thief Gus was about to name. Only what reaches the Evidence Board is proven.",
  },

  solution: {
    culpritId: "marlowe",
    headline: "Marlowe Finch dosed the glass.",
    motive:
      "For six years Marlowe skimmed from the lodge's takings and kept a second set of books. Gus found them, locked them in his safe, and planned to name the thief at the ten o'clock toast. Marlowe needed the toast never to happen.",
    method:
      "The blackout was the chance. Marlowe lit two candles, left one burning on the front desk so the desk would look occupied, unlocked the cloakroom with the key behind the desk, took the sleeping drops from Dr. Crane's bag, crossed the dark Great Hall to the study and emptied the vial into Gus's glass.",
    timeline: [
      { time: "8:40", text: "Remy asks Gus for a loan in the study, is refused, and loses a cufflink in the tussle." },
      { time: "8:50", text: "Sasha and Gus row in the kitchen over the chef's contract." },
      { time: "9:15", text: "Gus pours his toast glass and is called upstairs. The study stands unlocked." },
      { time: "9:20", text: "Lights out. The mains-powered radio goes dead. Marlowe lights two candles and leaves one burning on the desk." },
      { time: "9:22", text: "Marlowe unlocks the cloakroom and takes the sleeping drops from Dr. Crane's bag." },
      { time: "9:24", text: "Sasha rings the front desk three times for candles. Nobody is there. At the same minute, at the other end of the lodge, Remy forces the lounge till." },
      { time: "9:25", text: "Marlowe doses the glass by candlelight. Wax drips on the desk. The vial is left behind the curtain to point at the doctor." },
      { time: "9:27", text: "Marlowe slips back across the Great Hall, hangs the cloakroom key on its hook and hides the spare candle stub." },
      { time: "9:30", text: "The generator catches. The radio comes back to an empty desk; the road crew hails the lodge four times." },
      { time: "9:34", text: "Marlowe, back in the chair at last, answers the radio." },
      { time: "9:40", text: "Gus locks himself in, rehearses his speech and drinks his toast." },
    ],
    proof: [
      {
        title: "The empty chair",
        cardIds: ["radio-power", "road-log"],
        text: "Marlowe swore to never leaving the chair. But the radio runs off the mains, so there was nothing to mind once the lights went. And when it came back at 9:30, the road crew called an empty desk until 9:34.",
      },
      {
        title: "The bell nobody answered",
        cardIds: ["bell"],
        text: "Sasha rang the front desk three times at about 9:24. The KITCHEN tag was never reset. Nobody was in that chair.",
      },
      {
        title: "The candle",
        cardIds: ["wax", "kit-window", "candle-box"],
        text: "The glass was dosed by candlelight, and every candle in the lodge lives under the front desk. The candle the twins saw burning there was a decoy: nobody sat behind it.",
      },
      {
        title: "The cloakroom key",
        cardIds: ["cloakroom", "bag-wax"],
        text: "The drops were in a bag locked in the cloakroom since 6:10. The only key hangs behind the front desk.",
      },
      {
        title: "The books in the safe",
        cardIds: ["ledger", "bank-letter"],
        text: "Gus's toast notes promised to name a six-year thief. The second set of books is in the hand that has filled the guest register for eleven years, and only one person has been at that desk so long.",
      },
    ],
    cleared: [
      {
        characterId: "remy",
        cardIds: ["photo", "till", "remy-bills"],
        text: "The cufflink was lost at 8:40, before the glass was even poured; the 9:05 photograph shows the open cuff. At 9:24 Remy was at the far end of the lodge, forcing the lounge till.",
      },
      {
        characterId: "crane",
        cardIds: ["cloakroom", "library-lamp"],
        text: "The drops were Dr. Crane's, but the bag was locked in the cloakroom all evening, and Captain Pike watched the doctor writing in the library for the whole blackout.",
      },
      {
        characterId: "sasha",
        cardIds: ["butterscotch", "bottle-clean"],
        text: "Sasha did row with Gus, about the contract. But the butterscotch needed stirring every second from 9:10, and it came out flawless.",
      },
      {
        characterId: "pike",
        cardIds: ["porch-pipe"],
        text: "Pike wanted his half of the lodge back and was told no. But his pipe glowed on the porch from the first dark minute to the last.",
      },
      {
        characterId: "wren",
        cardIds: ["wren-typed"],
        text: "Wren came to expose an old business deal, not to hurt anyone. The page in the typewriter shows fourteen lines typed blind, start to finish of the blackout.",
      },
      {
        characterId: "jules",
        cardIds: ["jules-piano"],
        text: "Jules asked Gus for money and got a cold letter. But the waltz in the music room never paused.",
      },
      {
        characterId: "kit",
        cardIds: ["kit-crank"],
        text: "Kit's master key opens every door, and the long blackout was Kit's doing. But the generator only starts if the crank never stops, and it caught at 9:30.",
      },
      {
        characterId: "marsh",
        cardIds: ["marsh-latch"],
        text: "Marsh did bring a will that put the lodge in Marsh's own hands. But the card-room latch jammed, and Marsh was shut in until 9:45.",
      },
      {
        characterId: "bellamy",
        cardIds: ["bellamy-cellar"],
        text: "Bellamy wanted to buy the lodge and was laughed at. But Bellamy spent the blackout in the cellar with the Brill twins.",
      },
      {
        characterId: "grey",
        cardIds: ["grey-shutter"],
        text: "Grey had been sacked that morning. But Grey was on the top landing with Gus himself, holding the shutter while he tied it down.",
      },
      {
        characterId: "vale",
        cardIds: ["vale-photos"],
        text: "Vale carries a home-made sleeping tincture. But seven timed photographs put Vale in the conservatory, hand in frame, every two minutes of the blackout.",
      },
      {
        characterId: "ferris",
        cardIds: ["ferris-lift"],
        text: "Ferris signed six clean audits without really looking, which is how the thefts went unnoticed. But Ferris spent the blackout locked in a lift between floors.",
      },
      {
        characterId: "ashby",
        cardIds: ["ashby-darkroom"],
        text: "Ashby was about to lose an allowance and said something bitter about it. But the darkroom chart is filled in every ninety seconds, and the print came out flawless.",
      },
    ],
    epilogue:
      "When the road reopens at dawn, the sheriff finds a candle stub in the manager's coat pocket and six years of careful handwriting in the safe.",
  },
};
