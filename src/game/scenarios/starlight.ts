import "server-only";
import type { Scenario } from "./types";

// FIREWORKS AT STARLIGHT PIER
// One fixed solution. Every card is a true fact; the culprit's only lies are
// spoken ones. This file is server-only: nothing here reaches a browser except
// through src/game/view.ts.

const CULPRIT_HAND = ["page-dolly", "page-rex", "page-sparks"];

const DEAL_8: Record<string, string[]> = {
  leo: CULPRIT_HAND,
  dolly: ["programme", "fire-dive", "ladder"],
  rex: ["bandstand-empty", "booth-bolt", "ivy-page"],
  mabel: ["soot-glove", "barge-cues", "ivy-rail"],
  sparks: ["flue-cloth", "dolly-rush", "watch-clock"],
  ivy: ["yard-gate", "black-book", "bland-key"],
  bland: ["clipping", "kitty-wheel", "kitty-will"],
  kitty: ["shoe-white", "sheet-music", "gramophone"],
};

// Characters nine to fourteen each bring three cards into play: a true fact
// that points at them, the fact that clears them, and one extra.
const LATE_ARRIVALS: { id: string; suspicion: string; alibi: string; extra: string }[] = [
  { id: "flint", suspicion: "flint-iou", alibi: "flint-jackpot", extra: "final-demand" },
  { id: "holt", suspicion: "holt-mooring", alibi: "holt-cruise", extra: "band-room-door" },
  { id: "queenie", suspicion: "queenie-notice", alibi: "queenie-tombola", extra: "stove-safe" },
  { id: "swann", suspicion: "swann-negatives", alibi: "swann-plates", extra: "apron-line" },
  { id: "thorne", suspicion: "thorne-cheque", alibi: "thorne-dais", extra: "mabel-audit" },
  { id: "toby", suspicion: "toby-wages", alibi: "toby-fanfare", extra: "sparks-cert" },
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
      deal.mabel = deal.mabel.map((c) => (c === "ivy-rail" ? x.alibi : c));
      deal.rex = deal.rex.map((c) => (c === "ivy-page" ? x.suspicion : c));
      deal[x.id] = ["ivy-rail", "ivy-page", x.extra];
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

export const starlight: Scenario = {
  id: "starlight",
  title: "Fireworks at Starlight Pier",
  teaser:
    "Last night of the season at a seaside funfair. While every face is turned up to the fireworks, somebody climbs onto the owner's office roof. He kept a little black book of everyone's secrets, and one of them was worth killing for.",
  spoilerNote:
    "This case has one solution. Anyone who has already seen the reveal knows the answer, so play it with people who haven't.",
  minPlayers: 5,
  maxPlayers: 14,
  victim: "“Lucky” Jack Calloway",
  accusationPrompt: "Who blocked the stovepipe?",
  opening: [
    "Starlight Pier closes for the winter tonight with its Grand Fireworks. Its owner, “Lucky” Jack Calloway, is not a popular man. He keeps a little black book, and everyone who works on the pier is in it: what they did, and what they pay him to keep quiet.",
    "At half past eight Calloway shut himself in his office, a wooden cabin behind the Pavilion at the pier head, to count the season's takings. He lit his little stove and locked the door from the inside, as he always did.",
    "At ten the door was broken down. Calloway was slumped over his desk, the stove still burning and the cabin thick with fumes. Up on the roof, the stovepipe had been stuffed tight with cloth.",
  ],
  timeline: [
    { time: "8:30", text: "Calloway collects the cashbox from the ticket booth, goes to his office, lights the stove and locks himself in." },
    { time: "8:55", text: "The night watchman passes the office. Smoke is rising freely from the stovepipe." },
    { time: "9:00", text: "The Grand Fireworks begin. Every ride stops and every light on the pier goes out." },
    { time: "9:15", text: "The fireworks end. The lights come back on." },
    { time: "9:20", text: "The watchman passes again. No smoke. He assumes the stove has gone out." },
    { time: "10:00", text: "The office door is broken down. Calloway is dead at his desk." },
  ],
  keyQuestion:
    "The stovepipe was smoking at 8:55 and dead at 9:20. In between came the fireworks: fifteen minutes with the pier in darkness and every face turned up to the sky. That is when somebody climbed onto the office roof and stuffed the pipe. Where were you during the fireworks?",

  characters: [
    {
      id: "leo",
      name: "Leo Ferrante",
      role: "Bandleader",
      sigil: "LF",
      intro: "Leader of the Pavilion dance band for six summers, in a white jacket, white gloves and white shoes. Charming, exact, and never photographed.",
      statement: "I was on the bandstand with my scores, right through the fireworks.",
      truth: "You stayed on the bandstand going through your scores while the band went to watch the fireworks.",
      secret: "You dislike being photographed and you never talk about where you worked before the pier. People have started to notice.",
      advice: "Your statement is on the record. If someone pokes at it, explain it calmly.",
    },
    {
      id: "dolly",
      name: "Dolly Pepper",
      role: "Sweet-Stall Owner",
      sigil: "DP",
      intro: "Runs the candy-floss and lemonade stall beside the Pavilion, in a pink striped apron you can see from the beach.",
      statement: "I was at my stall spinning floss. The fireworks are my best fifteen minutes of the year.",
      truth: "Exactly as you said: at the floss machine without a pause, with a queue the whole time.",
      secret: "You water the lemonade, and you are six weeks behind with the rent. Calloway had told you the stall goes to his cousin on Monday.",
      advice: "Something of yours was used tonight and people will ask about it. You hung it out to dry behind the Pavilion before the fireworks. Ask who could get to it there.",
    },
    {
      id: "rex",
      name: "Rex Marlin",
      role: "High Diver",
      sigil: "RM",
      intro: "“The Human Comet”: every night he climbs the diving tower and dives into a tank of water in flames. He can climb anything.",
      statement: "I was on the diving tower from before the first rocket. I dive on the last one.",
      truth: "Exactly as you said: up the tower at two minutes to nine, on the platform in the spotlight, and into the tank at ten past.",
      secret: "Since a bad fall three years ago you dive from the lower platform, and a trick of mirrors makes it look like the top. Calloway knew, and charged you five pounds a week.",
      advice: "You are the best climber on the pier and everybody knows it. Two thousand people watched you for the whole fifteen minutes.",
    },
    {
      id: "mabel",
      name: "Mabel Quirk",
      role: "Cashier",
      sigil: "MQ",
      intro: "Has sat in the ticket booth at the pier gates for nineteen years. Every penny the pier takes passes through her hands first.",
      statement: "I was bolted in my booth counting the late takings. Mr Calloway's rule.",
      truth: "Exactly as you said: bolted into the booth from the outside, as on every night, until the watchman let you out.",
      secret: "Last winter you borrowed eleven pounds from the till for your mother's doctor. You paid back every penny, but Calloway wrote it in his book all the same.",
      advice: "You handle the money, so expect questions. You could not have left the booth if you had wanted to.",
    },
    {
      id: "sparks",
      name: "Arthur “Sparks” Doyle",
      role: "Pier Electrician",
      sigil: "AD",
      intro: "Keeps the lights burning and the rides turning, and fires the Grand Fireworks himself. Every ladder and tool on the pier is his.",
      statement: "I was out on the barge firing the display. Forty-six rockets, every one by hand.",
      truth: "Exactly as you said: on the firework barge, a hundred yards off the pier end, for the whole display.",
      secret: "Two years ago you signed the big wheel's inspection certificate yourself, because the real inspector never came. Calloway found out.",
      advice: "Your ladder turned up somewhere it should not be. You were on the water with the harbour master alongside.",
    },
    {
      id: "ivy",
      name: "Ivy Lockhart",
      role: "Band Singer",
      sigil: "IL",
      intro: "The voice of the Pavilion band, in a silver dress and long white gloves. She joined this summer and outshone the band within a week.",
      statement: "I was at the pier rail with the boys from the band, watching the fireworks.",
      truth: "Exactly as you said: at the rail with the trumpet section for the whole display.",
      secret: "You are still under contract to an agency in the city and are singing here under a borrowed name. Calloway found out and was taking a third of your wages.",
      advice: "You wear white gloves and you work in the Pavilion, and both will matter tonight. Four trumpeters stood next to you.",
    },
    {
      id: "bland",
      name: "Horace Bland",
      role: "Night Watchman",
      sigil: "HB",
      intro: "Walks the pier all night with a lantern and a ring of keys. It was Bland who noticed the stovepipe had stopped smoking.",
      statement: "I was on my round at the shore end. It is the pickpockets' favourite quarter of an hour.",
      truth: "Exactly as you said: walking your round at the landward end of the pier for the whole display.",
      secret: "Calloway docked your pay all summer for a lantern you did not break. You have said in the tea room what you would like to do about it.",
      advice: "You hold keys that matter tonight. Your watchman's clock recorded every stop on your round.",
    },
    {
      id: "kitty",
      name: "Kitty Sinclair",
      role: "Calloway's Stepdaughter",
      sigil: "KS",
      intro: "Calloway's stepdaughter and only family, back from the city for the last night of the season. She has not spoken to him in two years.",
      statement: "I was stuck at the top of the big wheel. They stop it for the fireworks.",
      truth: "Exactly as you said: in a gondola at the very top of the big wheel, from the first rocket to the last.",
      secret: "You came back to ask him to sell the pier and give you your late mother's share. You had not yet found the nerve to knock on his door.",
      advice: "You inherit the pier, and people will count that against you. Nobody gets off a stopped wheel.",
    },
    {
      id: "flint",
      name: "Sidney Flint",
      role: "Arcade Owner",
      sigil: "SF",
      intro: "Owns the penny arcade and takes bets on the side. One of the few people on the pier Calloway owed money to, and not the other way round.",
      statement: "I was in my arcade. A machine paid out the jackpot and I had a crowd to see fair play.",
      truth: "Exactly as you said: in the arcade, counting out a jackpot in pennies in front of a crowd.",
      secret: "The jackpot machine has not paid out in four years because you fixed it. Tonight it finally slipped.",
      advice: "Calloway owed you money that was due tonight, and you wrote him a rude note about it. A dead man pays no debts: say so.",
    },
    {
      id: "holt",
      name: "Ezra Holt",
      role: "Boatman",
      sigil: "EH",
      intro: "Runs the pleasure launch from the pier steps: round the bay and back for sixpence. Forty years on this water.",
      statement: "I was out in the bay with a full boat. Fireworks cruise, a shilling a head.",
      truth: "Exactly as you said: out in the bay with twelve passengers for the whole display.",
      secret: "Calloway had cancelled your mooring for next season. Without the pier steps you have no business.",
      advice: "You had a loud quarrel with him this week. Twelve passengers can say where you were.",
    },
    {
      id: "queenie",
      name: "Queenie Lamb",
      role: "Tea-Room Manageress",
      sigil: "QL",
      intro: "Has run the Pier Tea Room, and the pier's gossip, for a quarter of a century.",
      statement: "I was calling the Grand Tombola in the tea room. Sixty numbers, and I called every one.",
      truth: "Exactly as you said: at the tombola drum in the tea room for the whole display.",
      secret: "You have been feeding half the pier's staff for nothing all summer and hiding it in the accounts.",
      advice: "Calloway gave you notice, and you said something unwise about it. Your voice was on the tea-room loudspeaker the whole time.",
    },
    {
      id: "swann",
      name: "Bertie Swann",
      role: "Pier Photographer",
      sigil: "BS",
      intro: "The pier's walking photographer: he snaps you on the promenade and sells you the print for a shilling.",
      statement: "I was at the shore end with my tripod, photographing the display over the whole pier.",
      truth: "Exactly as you said: under the entrance arch at the shore end, taking plate after plate.",
      secret: "You once photographed a page of Calloway's black book through his office window. He took the negative, and has held it over you ever since.",
      advice: "You know what is in that book and it shows. Your plates prove where your camera stood.",
    },
    {
      id: "thorne",
      name: "Councillor Agatha Thorne",
      role: "Town Councillor",
      sigil: "AT",
      intro: "Chairman of the council's entertainments committee, here to start the fireworks and be seen doing it.",
      statement: "I was on the dignitaries' platform with the Mayor. I pressed the button myself.",
      truth: "Exactly as you said: on the platform beside the Mayor from the first rocket to the last.",
      secret: "You accepted a hundred pounds from Calloway to vote through his pier extension. He kept the cancelled cheque.",
      advice: "That cheque may surface. The whole town watched you stand on that platform.",
    },
    {
      id: "toby",
      name: "Toby Reed",
      role: "First Trumpet",
      sigil: "TR",
      intro: "First trumpet of the Pavilion band, in the same white jacket, gloves and shoes as the rest of them. Spokesman for the band when wages are late.",
      statement: "I was up on the Pavilion balcony playing the fanfares. One before every set piece.",
      truth: "Exactly as you said: on the balcony in a spotlight, playing a fanfare every few minutes.",
      secret: "You have been offered the bandleader's job at a rival pier and have not told the band.",
      advice: "You wear the band's whites, and you threatened Calloway over the wages. Everybody heard where you were.",
    },
  ],

  cards: {
    // ── What points at the truth ────────────────────────────────────────────
    programme: {
      id: "programme",
      title: "The Pavilion programme",
      kind: "record",
      text: "Tonight's Pavilion programme: “9:00 to 9:15, GRAND FIREWORKS. The band rests. A recorded march will be played through the loudspeakers.”",
      lead: "Ask the table: what was the band doing during the fireworks?",
    },
    "bandstand-empty": {
      id: "bandstand-empty",
      title: "The empty bandstand",
      kind: "witness",
      text: "The band's drummer: “We all went to the rail to watch. I came back at five past nine for my cigarettes. The bandstand was empty, and a white jacket was hanging on the conductor's chair.”",
      lead: "Ask Leo who was on the bandstand at five past nine.",
    },
    ladder: {
      id: "ladder",
      title: "The ladder",
      kind: "object",
      text: "The electrician's ladder, kept against the generator shed, was found propped at the back of Calloway's office. On the third rung is a smear of chalky white shoe-cleaner, still damp.",
      lead: "Ask the table: who on this pier wears white shoes?",
    },
    "soot-glove": {
      id: "soot-glove",
      title: "The glove in the sand bucket",
      kind: "object",
      text: "Pushed deep into the fire bucket behind the Pavilion: one white cotton glove, a man's large, black with soot from fingertips to wrist.",
      lead: "Ask the table to show their gloves.",
    },
    "flue-cloth": {
      id: "flue-cloth",
      title: "What was in the pipe",
      kind: "object",
      text: "The cloth pulled out of the stovepipe is a pink striped apron from the sweet stall. It had been hanging on the washing line in the yard behind the Pavilion since before the fireworks.",
      lead: "Ask Dolly where her apron was at nine o'clock.",
    },
    "yard-gate": {
      id: "yard-gate",
      title: "The yard",
      kind: "object",
      text: "Calloway's office stands in a yard behind the Pavilion. The gate from the promenade was padlocked all evening, and only Calloway and the watchman hold that key. The only other way into the yard is the back door of the Pavilion band room.",
      lead: "Ask the table: who uses the Pavilion band room?",
    },
    "black-book": {
      id: "black-book",
      title: "A page of the black book",
      kind: "record",
      text: "A page of Calloway's black book: “L.F. Real name Leonard Farrow. Walked out of the Midland Bank in 1924 with four thousand pounds of other people's money. Twenty pounds a month since the day I hired him.”",
      lead: "Ask the table: whose initials are L.F.?",
    },
    clipping: {
      id: "clipping",
      title: "The cutting in the desk",
      kind: "record",
      text: "A yellowed newspaper cutting in Calloway's desk: “BANK CLERK VANISHES WITH £4,000. Police seek Leonard Farrow, 29, a gifted amateur musician who conducted the bank's own orchestra.” Somebody has cut the photograph out.",
      lead: "Ask the table: who on this pier is never photographed?",
    },

    // ── What clears the innocent ────────────────────────────────────────────
    "dolly-rush": {
      id: "dolly-rush",
      title: "The floss queue",
      kind: "witness",
      text: "The stallholders on either side: Dolly Pepper spun candy floss without a pause through the whole display. Her box held a hundred and forty paper cones at five to nine and twelve at a quarter past.",
      lead: "Ask Dolly how business was during the fireworks.",
    },
    "fire-dive": {
      id: "fire-dive",
      title: "The fire dive",
      kind: "witness",
      text: "Two thousand people watched it: Rex Marlin climbed the diving tower at two minutes to nine, stood on the platform in a spotlight through the display, and dived in flames on the last rocket at ten past.",
      lead: "Ask Rex where he stood during the fireworks.",
    },
    "booth-bolt": {
      id: "booth-bolt",
      title: "The bolted booth",
      kind: "witness",
      text: "The watchman: “Mr Calloway's rule. I bolt Miss Quirk into the ticket booth from the outside while she counts the late takings. Bolted her in at 8:40, let her out at 9:25. The bolt had not been touched.”",
      lead: "Ask Mabel how she gets out of the booth at night.",
    },
    "barge-cues": {
      id: "barge-cues",
      title: "The firing sheet",
      kind: "record",
      text: "The firing sheet from the firework barge, a hundred yards off the pier end: forty-six cues, each ticked as fired. The harbour master's launch lay alongside throughout. “Doyle lit every one himself and never left the barge.”",
      lead: "Ask Sparks where the fireworks are fired from.",
    },

    // ── What muddies the water ──────────────────────────────────────────────
    "page-dolly": {
      id: "page-dolly",
      title: "A page of the black book",
      kind: "record",
      text: "A page of Calloway's black book: “D.P. Waters the lemonade three to one. Six weeks behind with the rent. Stall goes to cousin Fred on Monday. She says over her dead body. We shall see whose.”",
      lead: "Ask Dolly what happens to her stall on Monday.",
    },
    "page-rex": {
      id: "page-rex",
      title: "A page of the black book",
      kind: "record",
      text: "A page of Calloway's black book: “R.M. The great dive is a cheat. Lower platform and mirrors since his fall. Five pounds a week or the newspapers hear of it. Climbs like a cat: watch him.”",
      lead: "Ask Rex what Calloway knew about the dive.",
    },
    "page-sparks": {
      id: "page-sparks",
      title: "A page of the black book",
      kind: "record",
      text: "A page of Calloway's black book: “A.D. Signed the big wheel's safety certificate himself. One word from me and he never works again. His ladders, his keys, his tools: my pier.”",
      lead: "Ask Sparks who signed the big wheel's certificate.",
    },

    // ── Extra cast (6–8 players) ────────────────────────────────────────────
    "ivy-page": {
      id: "ivy-page",
      title: "A page of the black book",
      kind: "record",
      text: "A page of Calloway's black book: “I.L. Not her real name. Still under contract to Bellman's Agency, who would like to know where she is. One third of her wages to me.”",
      lead: "Ask Ivy what her real name is.",
    },
    "ivy-rail": {
      id: "ivy-rail",
      title: "At the rail",
      kind: "witness",
      text: "Four trumpeters from the band: Miss Lockhart stood between them at the pier rail from the first rocket to the last, and sang along with the loudspeaker march. She was still wearing both her gloves.",
      lead: "Ask Ivy who she watched the fireworks with.",
    },
    gramophone: {
      id: "gramophone",
      title: "The gramophone",
      kind: "object",
      text: "The loudspeaker march came from an automatic gramophone in the Pavilion: six records, fifteen minutes, and nobody needed to mind it. The bandleader set it going himself at nine and sent the sound boy off to watch the fireworks.",
      lead: "Ask Leo who looked after the gramophone.",
    },
    "bland-key": {
      id: "bland-key",
      title: "The watchman's grievance",
      kind: "witness",
      text: "The tea-room girls heard it on Tuesday: the night watchman, counting his docked wages, said, “One of these nights I shall lock that man in his office and lose the key.” He carries the only other key to the yard gate.",
      lead: "Ask Horace what he said in the tea room on Tuesday.",
    },
    "watch-clock": {
      id: "watch-clock",
      title: "The watchman's clock",
      kind: "record",
      text: "The watchman's tell-tale clock, which he must wind with a key chained at each station: pier gates 9:00, arcade 9:05, boathouse 9:10, big wheel 9:15. All four stations are at the shore end, three hundred yards from the office.",
      lead: "Ask Horace where his round took him during the fireworks.",
    },
    "shoe-white": {
      id: "shoe-white",
      title: "The shoe-cleaner",
      kind: "object",
      text: "The smear on the ladder is Snowdrop shoe-white. The pier shop sold its whole stock in June to one customer: the Pavilion band, for their white shoes. Nobody else on the pier wears white shoes.",
      lead: "Ask the table: who is in the Pavilion band?",
    },
    "kitty-will": {
      id: "kitty-will",
      title: "The will",
      kind: "record",
      text: "Calloway's will, in the office safe: Starlight Pier and everything on it passes to his stepdaughter, Katherine Sinclair.",
      lead: "Ask Kitty who owns the pier now.",
    },
    "kitty-wheel": {
      id: "kitty-wheel",
      title: "The top of the wheel",
      kind: "witness",
      text: "The big wheel's operator: he stops the wheel for the fireworks with gondola 7 at the very top, and tonight gondola 7 held one passenger, Miss Sinclair. “She went up at two minutes to nine and came down at seventeen minutes past. Nobody gets off in between.”",
      lead: "Ask Kitty where she watched the fireworks from.",
    },
    "sheet-music": {
      id: "sheet-music",
      title: "Inside the apron",
      kind: "object",
      text: "Rolled up inside the apron, to pack the pipe tight: twenty pages of music. It is the conductor's full score of tonight's fireworks medley. The players have only their own parts; there is one full score.",
      lead: "Ask Leo where his score of the fireworks medley is.",
    },

    // ── Late arrivals (9–14 players): what points at them, what clears them ─
    "flint-iou": {
      id: "flint-iou",
      title: "The note on the spike",
      kind: "record",
      text: "On the spike on Calloway's desk: “Jack. Three hundred pounds, due tonight, as agreed. Pay up, or I shall take it out of you another way. S. Flint.”",
      lead: "Ask Sidney what Calloway owed him.",
    },
    "flint-jackpot": {
      id: "flint-jackpot",
      title: "The jackpot",
      kind: "witness",
      text: "A crowd in the penny arcade: the big machine paid out its jackpot at three minutes past nine, and Mr Flint spent the rest of the display counting four hundred and eighty pennies into a holidaymaker's hat, out loud.",
      lead: "Ask Sidney what happened in the arcade at three minutes past nine.",
    },
    "holt-mooring": {
      id: "holt-mooring",
      title: "The cancelled mooring",
      kind: "record",
      text: "A carbon copy in Calloway's files: “Mr Holt. Your mooring at the pier steps is cancelled from the end of this season.” The pier fishermen heard the boatman's answer on Wednesday: “Then I shall see you at the bottom of the bay.”",
      lead: "Ask Ezra what he said to Calloway on Wednesday.",
    },
    "holt-cruise": {
      id: "holt-cruise",
      title: "The fireworks cruise",
      kind: "record",
      text: "Twelve numbered tickets for the Fireworks Cruise, a shilling each. The launch left the pier steps at ten to nine and tied up again at twenty past. All twelve passengers say Holt never left the tiller.",
      lead: "Ask Ezra where his boat was during the fireworks.",
    },
    "queenie-notice": {
      id: "queenie-notice",
      title: "Notice to quit",
      kind: "record",
      text: "Pinned inside the tea-room larder: a week's notice from Calloway, ending twenty-five years' service. Across it, in the manageress's handwriting: “He will leave this pier before I do.”",
      lead: "Ask Queenie what she meant by that.",
    },
    "queenie-tombola": {
      id: "queenie-tombola",
      title: "The Grand Tombola",
      kind: "record",
      text: "The tombola sheet from the tea room: sixty numbers drawn between nine and a quarter past. Eighty players marked their cards to Mrs Lamb's voice, and she called every number herself.",
      lead: "Ask Queenie who was calling the tombola.",
    },
    "swann-negatives": {
      id: "swann-negatives",
      title: "The seized negatives",
      kind: "object",
      text: "In Calloway's safe: an envelope of glass negatives marked “B. Swann. Mine now.” One shows a page of the black book, photographed through the office window. The photographer knows what is in that book.",
      lead: "Ask Bertie what he photographed through the office window.",
    },
    "swann-plates": {
      id: "swann-plates",
      title: "Twelve plates",
      kind: "object",
      text: "Twelve photographic plates of tonight's display, each showing the whole length of the pier with the fireworks above it. They can only have been taken from the entrance arch at the shore end. The tripod's feet are still marked in the gravel there.",
      lead: "Ask Bertie where he set up his camera.",
    },
    "thorne-cheque": {
      id: "thorne-cheque",
      title: "The cancelled cheque",
      kind: "record",
      text: "In the black book's back pocket: a cancelled cheque for one hundred pounds from J. Calloway to A. Thorne, dated the week the council approved the pier extension.",
      lead: "Ask the Councillor what Calloway paid her for.",
    },
    "thorne-dais": {
      id: "thorne-dais",
      title: "The dignitaries' platform",
      kind: "witness",
      text: "The town clerk: Councillor Thorne pressed the button for the first rocket at nine precisely and stood beside the Mayor on the platform until the last. The Gazette's reporter was two feet away, writing down her hat.",
      lead: "Ask the Councillor who she stood with during the display.",
    },
    "toby-wages": {
      id: "toby-wages",
      title: "The band's wages",
      kind: "witness",
      text: "The Pavilion doorman heard it on Friday: the first trumpet, in his band whites, shouting through Calloway's office door, “Pay the band by Saturday night or you will be sorry you ever heard of us.”",
      lead: "Ask Toby what the band is owed.",
    },
    "toby-fanfare": {
      id: "toby-fanfare",
      title: "The fanfares",
      kind: "witness",
      text: "The whole pier heard and saw it: a trumpet fanfare from the Pavilion balcony before each of the five set pieces, at 9:00, 9:03, 9:07, 9:10 and 9:14, played by Mr Reed in a spotlight.",
      lead: "Ask Toby where he played during the fireworks.",
    },

    // ── Extra exhibits for large tables ─────────────────────────────────────
    "final-demand": {
      id: "final-demand",
      title: "On the blotter",
      kind: "record",
      text: "Pressed into Calloway's desk blotter, readable in a mirror, from a note written this afternoon: “L.F. No more monthly payments. Bring me all of it by ten tonight, or I telephone the bank.”",
      lead: "Ask the table: who was due at Calloway's office by ten?",
    },
    "band-room-door": {
      id: "band-room-door",
      title: "The band-room door",
      kind: "object",
      text: "The back door of the Pavilion band room, which opens into the yard, is kept bolted on the inside. Tonight the bolt was found drawn back, with a sooty fingermark on the knob.",
      lead: "Ask the table: who was in the band room during the fireworks?",
    },
    "stove-safe": {
      id: "stove-safe",
      title: "The stove",
      kind: "object",
      text: "Calloway's stove was swept and serviced last week and burned cleanly every evening since. The pipe did not block itself: the cloth was rammed in from above, an arm's length down.",
      lead: "Ask the table: who could reach the top of a nine-foot stovepipe?",
    },
    "apron-line": {
      id: "apron-line",
      title: "The washing line",
      kind: "witness",
      text: "The sweet stall's neighbour: the pink apron was pegged on the line in the yard at half past eight, after a lemonade spill. By ten to nine the pegs were bare. Its owner had not left her counter in between.",
      lead: "Ask Dolly when she last saw her apron.",
    },
    "mabel-audit": {
      id: "mabel-audit",
      title: "The cashier's page",
      kind: "record",
      text: "A page of Calloway's black book: “M.Q. Borrowed eleven pounds from the till last winter. Paid back in full by March.” Then, in different ink: “Nothing more to be had here. Honest as the day.”",
      lead: "Ask Mabel what Calloway had on her.",
    },
    "sparks-cert": {
      id: "sparks-cert",
      title: "The new certificate",
      kind: "record",
      text: "In the generator shed, dated this morning: a genuine safety certificate for the big wheel, signed by the county inspector, with a note. “Thank you for owning up, Mr Doyle. All in order now.”",
      lead: "Ask Sparks what the inspector said this morning.",
    },
  },

  // Every core card (the first fifteen above) is dealt at every player count.
  // Nobody holds a card whose main job is to clear themselves, and the culprit
  // holds no line of proof.
  deals: {
    5: {
      leo: CULPRIT_HAND,
      dolly: ["programme", "fire-dive", "ladder"],
      rex: ["bandstand-empty", "booth-bolt", "black-book"],
      mabel: ["soot-glove", "barge-cues", "yard-gate"],
      sparks: ["flue-cloth", "dolly-rush", "clipping"],
    },
    6: {
      leo: CULPRIT_HAND,
      dolly: ["programme", "fire-dive", "ladder"],
      rex: ["bandstand-empty", "booth-bolt", "ivy-page"],
      mabel: ["soot-glove", "barge-cues", "ivy-rail"],
      sparks: ["flue-cloth", "dolly-rush", "clipping"],
      ivy: ["yard-gate", "black-book", "gramophone"],
    },
    7: {
      leo: CULPRIT_HAND,
      dolly: ["programme", "fire-dive", "ladder"],
      rex: ["bandstand-empty", "booth-bolt", "ivy-page"],
      mabel: ["soot-glove", "barge-cues", "ivy-rail"],
      sparks: ["flue-cloth", "dolly-rush", "watch-clock"],
      ivy: ["yard-gate", "black-book", "bland-key"],
      bland: ["clipping", "gramophone", "shoe-white"],
    },
    8: DEAL_8,
    ...largeTableDeals(),
  },

  narration: {
    lobby: [
      "Welcome to Starlight Pier, on the last night of the season.",
      "Before the last rocket falls, one of you will do something unforgivable, and the rest of you must work out who.",
      "Everyone needs their own phone. When the whole crowd is through the gates, the host will start the game.",
    ],
    briefing: [
      "Starlight Pier closes tonight with its Grand Fireworks.",
      "Its owner, Lucky Jack Calloway, kept a little black book. Everyone who worked on the pier was in it. What they had done, and what they paid him to keep quiet.",
      "At half past eight he locked himself in his office to count the takings, and lit his stove. At ten, the door was broken down. Calloway was dead at his desk, and the stovepipe on the roof was stuffed with cloth.",
      "The pipe was blocked during the fireworks, between nine and a quarter past, while every face was turned to the sky. One of you did it.",
      "Now, quietly. Read the case on your screen. Then open your secret card. Keep it to yourself.",
      "When you know who you are, and what you are hiding, tap Ready.",
    ],
    interviews: [
      "Phones down. Eyes up.",
      "Go around the table. Introduce yourself in character, and say where you were during the fireworks.",
      "Then question each other. The innocent must tell the truth about what they saw, though they may be shy about their own secrets.",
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
      "Who blocked the stovepipe? Vote in secret. You cannot vote for yourself, and your vote locks the moment you cast it.",
    ],
    runoff: ["The table is split. It is a tie.", "Vote again, between the tied suspects only. Another tie, and the culprit walks free."],
    revealCaught: ["The table has spoken. And the table was right.", "{culprit}, played by {player}, blocked the stovepipe."],
    revealEscaped: [
      "The table has spoken. And the table was wrong.",
      "The real culprit was {culprit}, played by {player}, who strolls off Starlight Pier in a clean white jacket, a free soul.",
    ],
  },

  culpritBrief: {
    truth:
      "You did it. Your real name is Leonard Farrow, and eleven years ago you walked out of the Midland Bank with four thousand pounds. Calloway found out and has bled you for twenty pounds a month. This afternoon he demanded all of it by ten tonight. At ten to nine you slipped into the yard through the band room and took an apron from the washing line. At nine you set the gramophone going and sent the band to the rail. You hung up your white jacket, went back out through the band-room door, rolled your score inside the apron, carried the electrician's ladder to the back of the office, and rammed the bundle down the stovepipe.",
    dangers:
      "What can sink you: the programme shows the band was resting, and the drummer found the bandstand empty; there is shoe-white from your shoes on the ladder; you pushed a sooty white glove into the fire bucket; the only open way into the yard was the band room; and Calloway's book and an old newspaper cutting name Leonard Farrow. You don't know who holds which.",
    advice:
      "Your statement is on the record, so stand by it. Give the table a better story: everybody is in that black book. A stallholder about to lose her stall, a diver who climbs like a cat, an electrician whose ladder it was. Only what reaches the Evidence Board is proven.",
  },

  solution: {
    culpritId: "leo",
    headline: "Leo Ferrante blocked the stovepipe.",
    motive:
      "Leo Ferrante is Leonard Farrow, a bank clerk who vanished eleven years ago with four thousand pounds. Calloway recognised him, hired him, and charged him twenty pounds a month for silence. This afternoon Calloway demanded the whole sum by ten o'clock, or he would telephone the bank.",
    method:
      "The fireworks gave Leo fifteen minutes when the band was resting and nobody would look at the bandstand. He started the automatic gramophone, hung his white jacket on his chair, and went out through the band-room door into the locked yard. He rolled his score inside an apron he had taken from Dolly's washing line ten minutes earlier, fetched the electrician's ladder, climbed to the office roof and rammed the bundle down the stovepipe.",
    timeline: [
      { time: "8:30", text: "Calloway locks himself in his office and lights the stove. Dolly pegs her apron on the line in the yard." },
      { time: "8:40", text: "The watchman bolts Mabel into the ticket booth." },
      { time: "8:50", text: "Leo slips into the yard through the band room and takes the apron from the line." },
      { time: "9:00", text: "The fireworks begin. Leo starts the gramophone and sends the band and the sound boy to the rail. Rex is on the tower, Sparks on the barge, Kitty at the top of the wheel." },
      { time: "9:02", text: "Leo hangs up his white jacket, goes out through the band-room door and carries the ladder to the back of the office." },
      { time: "9:05", text: "The drummer finds the bandstand empty. Leo is on the office roof, ramming the apron and his score down the stovepipe." },
      { time: "9:09", text: "Leo climbs down, pushes his sooty glove into the fire bucket and goes back through the band room." },
      { time: "9:14", text: "Leo is back on the bandstand in his white jacket as the last set piece burns out." },
      { time: "9:20", text: "The watchman sees that the stovepipe has stopped smoking." },
    ],
    proof: [
      {
        title: "The empty bandstand",
        cardIds: ["programme", "bandstand-empty", "gramophone"],
        text: "Leo said he was on the bandstand throughout. But the band was resting, the march came from a gramophone that needed nobody, and at five past nine the drummer found the bandstand empty with a white jacket on the conductor's chair.",
      },
      {
        title: "The climb",
        cardIds: ["ladder", "soot-glove", "shoe-white"],
        text: "Whoever climbed to the roof left band shoe-white on the ladder and hid a man's white glove, black with soot. Only the Pavilion band wears white shoes and white gloves.",
      },
      {
        title: "The yard",
        cardIds: ["yard-gate", "band-room-door"],
        text: "The yard gate was padlocked all evening. The only other way in was the band-room door, and its bolt was found drawn back.",
      },
      {
        title: "What was in the pipe",
        cardIds: ["flue-cloth", "sheet-music"],
        text: "The pipe was packed with an apron taken from the yard, rolled around the one full score of the fireworks medley: the conductor's own.",
      },
      {
        title: "Leonard Farrow",
        cardIds: ["black-book", "clipping", "final-demand"],
        text: "Calloway's book names L.F. as Leonard Farrow, the musical bank clerk who vanished with four thousand pounds. Calloway had been bleeding him for years, and today he asked for everything.",
      },
    ],
    cleared: [
      {
        characterId: "dolly",
        cardIds: ["dolly-rush", "apron-line"],
        text: "It was Dolly's apron, but it was taken from the washing line while she served a queue that never stopped. She sold a hundred and twenty-eight cones of floss during the display.",
      },
      {
        characterId: "rex",
        cardIds: ["fire-dive"],
        text: "Rex climbs like a cat and had a secret worth five pounds a week. But he stood on the diving tower in a spotlight for the whole display and dived on the last rocket.",
      },
      {
        characterId: "mabel",
        cardIds: ["booth-bolt", "mabel-audit"],
        text: "Mabel was bolted into her booth from the outside, and Calloway's own book admits she paid back every penny.",
      },
      {
        characterId: "sparks",
        cardIds: ["barge-cues", "sparks-cert"],
        text: "It was Sparks's ladder, but he was a hundred yards out to sea firing forty-six rockets by hand. He had already owned up about the certificate.",
      },
      {
        characterId: "ivy",
        cardIds: ["ivy-rail"],
        text: "Ivy wears white gloves and uses the band room, but she stood at the rail between four trumpeters, with both gloves on.",
      },
      {
        characterId: "bland",
        cardIds: ["watch-clock"],
        text: "Horace held the yard key and a grudge. His watchman's clock puts him at the far end of the pier for every minute of the display.",
      },
      {
        characterId: "kitty",
        cardIds: ["kitty-wheel"],
        text: "Kitty inherits the pier. She watched the fireworks from a stopped gondola at the top of the big wheel.",
      },
      {
        characterId: "flint",
        cardIds: ["flint-jackpot"],
        text: "Sidney wanted his three hundred pounds, which a dead man cannot pay. He was counting pennies into a hat in front of a crowd.",
      },
      {
        characterId: "holt",
        cardIds: ["holt-cruise"],
        text: "Ezra's threat was a boatman's temper. He was out in the bay at the tiller with twelve paying passengers.",
      },
      {
        characterId: "queenie",
        cardIds: ["queenie-tombola"],
        text: "Queenie meant to outlast Calloway, not to harm him. Eighty tombola players heard her call sixty numbers.",
      },
      {
        characterId: "swann",
        cardIds: ["swann-plates"],
        text: "Bertie knew what was in the book, but his twelve plates could only have been taken from the shore end.",
      },
      {
        characterId: "thorne",
        cardIds: ["thorne-dais"],
        text: "The Councillor took a bribe and will answer for it. But she stood beside the Mayor for the whole display.",
      },
      {
        characterId: "toby",
        cardIds: ["toby-fanfare"],
        text: "Toby wears the band's whites and shouted about wages. He was on the balcony in a spotlight, playing five fanfares.",
      },
    ],
    epilogue:
      "The police found a conductor's score in the stovepipe with every page initialled L.F. Kitty Sinclair burned the black book in the same stove, unread, and reopened Starlight Pier in the spring.",
  },
};
