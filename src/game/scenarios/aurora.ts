import "server-only";
import type { Scenario } from "./types";

// LAST STOP ON THE AURORA EXPRESS
// One fixed solution. Every card is a true fact; the culprit's only lies are
// spoken ones. This file is server-only: nothing here reaches a browser except
// through src/game/view.ts.

const CULPRIT_HAND = ["beatrix-letter", "pell-record", "tilly-note"];

const DEAL_8: Record<string, string[]> = {
  wickes: CULPRIT_HAND,
  beatrix: ["dining-closed", "guard-watch", "footprints"],
  pell: ["galoshes", "fireman-log", "zora-galley"],
  tilly: ["chit", "bath-book", "needle-file"],
  brandt: ["mints", "saloon-corner", "scoresheet"],
  zora: ["window-latch", "dark-dining", "quince-iou"],
  quince: ["deed", "toy-parade", "merriweather-offer"],
  merriweather: ["zora-cards", "brandt-boots", "sill-snow"],
};

// Characters nine to fourteen each bring three cards into play: a true fact
// that points at them, the fact that clears them, and one extra.
const LATE_ARRIVALS: { id: string; suspicion: string; alibi: string; extra: string }[] = [
  { id: "nutt", suspicion: "nutt-report", alibi: "nutt-bells", extra: "pill-count" },
  { id: "lowe", suspicion: "lowe-debts", alibi: "lowe-snowman", extra: "visit-log" },
  { id: "volkova", suspicion: "volkova-ring", alibi: "volkova-reading", extra: "sale-terms" },
  { id: "crowe", suspicion: "crowe-pledge", alibi: "crowe-carols", extra: "beatrix-ticket" },
  { id: "lind", suspicion: "lind-tin", alibi: "lind-thumb", extra: "tilly-rehire" },
  { id: "hooke", suspicion: "hooke-clause", alibi: "hooke-dictation", extra: "journal" },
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
      deal.pell = deal.pell.map((c) => (c === "zora-galley" ? x.alibi : c));
      deal.zora = deal.zora.map((c) => (c === "quince-iou" ? x.suspicion : c));
      deal[x.id] = ["zora-galley", "quince-iou", x.extra];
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

export const aurora: Scenario = {
  id: "aurora",
  title: "Last Stop on the Aurora Express",
  teaser:
    "A night train halts in a snowdrift, high on a mountain pass. By morning a toymaker lies dead in a locked compartment, and the tablets that kept his heart beating turn out to be fakes.",
  spoilerNote:
    "This case has one solution. Anyone who has already seen the reveal knows the answer, so play it with people who haven't.",
  minPlayers: 5,
  maxPlayers: 14,
  victim: "Sir Ambrose Thackeray",
  accusationPrompt: "Who switched the tablets?",
  opening: [
    "The Aurora Express runs overnight across the mountains to the capital. Aboard tonight is Sir Ambrose Thackeray, owner of Thackeray & Sons, makers of the finest clockwork toys in the world. At nine tomorrow morning he is due to sign the firm away to a rival.",
    "Sir Ambrose has a weak heart. Every night at ten he takes one tablet from a silver case, and the whole train seems to know it.",
    "Tonight he took his tablet as usual. At half past eleven he was found in his berth, quite dead. The tablet left in his silver case was not medicine at all. Somebody had switched them.",
  ],
  timeline: [
    { time: "9:00", text: "In compartment 4 of Car B, Sir Ambrose's nurse fills his silver case with real tablets from the chemist's bottle. He watches her do it." },
    { time: "9:05", text: "Sir Ambrose locks his compartment, pockets the key and goes to the saloon car for cards." },
    { time: "9:31", text: "The train halts for a snowdrift on the Kestrel Pass." },
    { time: "9:40", text: "The line is cleared. The train moves on." },
    { time: "9:55", text: "Sir Ambrose returns to his compartment, takes his ten o'clock tablet and goes to bed." },
    { time: "11:30", text: "He is found dead in his berth." },
  ],
  keyQuestion:
    "The compartment door was locked from 9:05, and the sleeping-car attendant sat at the end of that corridor all evening: nobody went in by the door. The only other way in is the window, and nobody can reach a window on a moving train. So the tablets were switched while the train stood still, between 9:31 and 9:40. Where were you during the halt?",

  characters: [
    {
      id: "wickes",
      name: "Cornelius Wickes",
      role: "Master Clockmaker",
      sigil: "CW",
      intro: "Sir Ambrose's junior partner and the hands behind every Thackeray toy for thirty years. Precise, quiet, and travelling to witness the sale.",
      statement: "I sat over my coffee in the dining car until the train moved again.",
      truth: "You finished your supper in the dining car and lingered over a coffee.",
      secret: "You think the sale is a disgrace, and you have said so to Sir Ambrose in words you would not like repeated.",
      advice: "Your statement is on the record. If someone pokes at it, explain it calmly.",
    },
    {
      id: "beatrix",
      name: "Beatrix Fairfax",
      role: "Sir Ambrose's Sister",
      sigil: "BF",
      intro: "Sir Ambrose's widowed sister, who has lived on his allowance, and under his thumb, for twenty years.",
      statement: "I was in the bath car. It is the only hot bath between here and the capital and I had booked it.",
      truth: "Exactly as you said: in the bath, from before the halt until after the train moved off.",
      secret: "You are leaving. You have a ticket onward to Paris and a letter from your brother promising you a settlement out of the sale money. Nobody knows yet.",
      advice: "You wrote something sharp about your brother that may turn up. You needed him alive to sign tomorrow: say so.",
    },
    {
      id: "pell",
      name: "Nurse Agnes Pell",
      role: "Sir Ambrose's Nurse",
      sigil: "AP",
      intro: "Hired three months ago to look after Sir Ambrose's heart. It was Nurse Pell who filled the silver case tonight.",
      statement: "I filled the case at nine, with Sir Ambrose watching. Then I sat in the corner of the saloon with my knitting until he went to bed.",
      truth: "Exactly as you said. You never left your corner of the saloon car while he played cards.",
      secret: "You left your last hospital under a cloud: a patient was given the wrong tablets. It was a doctor's mistake and you took the blame to keep your place.",
      advice: "You filled the case, so people will look at you first. He watched you do it. Ask who could have reached the case after he locked his door.",
    },
    {
      id: "tilly",
      name: "Tilly Brass",
      role: "Apprentice Toymaker",
      sigil: "TB",
      intro: "The best young hands in the Thackeray workshop, until Sir Ambrose dismissed her last week for answering back.",
      statement: "I was in third class, asleep sitting up. Where else would I be?",
      truth: "You were not in third class. You spent the halt in the guard's van, mending the guard's pocket watch in exchange for supper.",
      secret: "You have no ticket. You stowed away to beg Sir Ambrose for your job back, and the conductor has been kind enough not to notice you.",
      advice: "Your statement is a fib and someone may be able to prove it. The truth costs you a fare, but it puts you in the guard's van at the one time that matters.",
    },
    {
      id: "brandt",
      name: "Otto Brandt",
      role: "Conductor",
      sigil: "OB",
      intro: "Conductor of the Aurora Express: every ticket, every door and every key on the train is his responsibility.",
      statement: "I was down on the line at the front of the train with a lamp while the crew dug us out.",
      truth: "Exactly as you said: standing in the snow at the plough with a lamp for the whole halt.",
      secret: "You know there is a girl aboard without a ticket, and you let her stay. It could cost you your job.",
      advice: "You were out in the snow and your boots show it. Say where you stood, and who stood next to you.",
    },
    {
      id: "zora",
      name: "Madame Zora",
      role: "Fortune Teller",
      sigil: "MZ",
      intro: "A travelling fortune teller working the first-class cars. At dinner she read Sir Ambrose's cards, and the whole dining car heard what she told him.",
      statement: "I was in the galley reading palms for the kitchen staff. They pay in pudding.",
      truth: "Exactly as you said: in the galley with the cook and the kitchen boys for the whole halt.",
      secret: "You cannot see the future. You tell every rich old man he will not see the morning, because the frightened ones tip best.",
      advice: "Your prediction came true and that looks terrible. Admit the trick, and name the cook.",
    },
    {
      id: "quince",
      name: "Major Hector Quince",
      role: "Card Player",
      sigil: "HQ",
      intro: "A retired major who has played cards with Sir Ambrose on this train for years, and has lost to him for most of them.",
      statement: "I was at the card table in the saloon, opposite Ambrose himself. Ask the scoresheet.",
      truth: "Exactly as you said: you did not leave the card table from nine until ten to ten.",
      secret: "You owe Sir Ambrose nine hundred pounds, and you do not have it.",
      advice: "Your debt will come up. Point out that you were sitting across the table from the man himself.",
    },
    {
      id: "merriweather",
      name: "Pippa Merriweather",
      role: "Rival Toymaker",
      sigil: "PM",
      intro: "Owner of Merriweather Toys. She offered to buy Thackeray & Sons and keep the workshop open, and was outbid.",
      statement: "I was in the observation car, winding up toys for the children. Someone had to keep them quiet.",
      truth: "Exactly as you said: on the observation-car floor with a dozen clockwork animals and every child on the train.",
      secret: "You are on this train to make Sir Ambrose one last offer before he signs. You never got the chance.",
      advice: "If the sale collapses, your offer is the next best. People will notice. Point to the children.",
    },
    {
      id: "nutt",
      name: "Percy Nutt",
      role: "Sleeping-Car Attendant",
      sigil: "PN",
      intro: "Attendant of Car B. His stool stands at the end of the corridor, and he carries a pass key to every compartment in it.",
      statement: "I was on my stool or answering bells in my own corridor. I never left Car B.",
      truth: "Exactly as you said: three bells during the halt, each a few steps from your stool, and the door of compartment 4 in sight the whole time.",
      secret: "Sir Ambrose caught you dozing last month and wrote to the company. You expect to be dismissed when the train gets in.",
      advice: "You hold a pass key and a grudge. The bell board shows where you were every three minutes.",
    },
    {
      id: "lowe",
      name: "Theo Lowe",
      role: "Sir Ambrose's Nephew",
      sigil: "TL",
      intro: "Sir Ambrose's cheerful, idle nephew, travelling on his uncle's ticket and expecting, one day, his uncle's money.",
      statement: "I was outside on the platform side, building a snowman with the children. Best nine minutes of the trip.",
      truth: "Exactly as you said: on the platform side of the train, in full view of the observation car.",
      secret: "You have run up debts in your uncle's name. He found out on Tuesday.",
      advice: "You were out in the snow, so expect questions. You were on the other side of the train, with an audience.",
    },
    {
      id: "volkova",
      name: "Countess Irina Volkova",
      role: "Old Acquaintance",
      sigil: "IV",
      intro: "A countess of a country that no longer exists. Forty years ago she was engaged to Ambrose Thackeray for exactly one summer.",
      statement: "I was in my compartment. My maid was reading to me. One does not go out in snow.",
      truth: "Exactly as you said: in your compartment, being read to, for the whole halt.",
      secret: "You still carry the ring he gave you, and you came aboard hoping he would recognise you. He did not.",
      advice: "The ring and an old grievance will count against you. The passenger next door heard every word your maid read.",
    },
    {
      id: "crowe",
      name: "Reverend Simeon Crowe",
      role: "Clergyman",
      sigil: "SC",
      intro: "Chaplain of a children's home that Thackeray & Sons has supplied with toys, and money, every Christmas for a generation.",
      statement: "I was in third class leading the carols. We sang right through the halt.",
      truth: "Exactly as you said: on your feet in third class, conducting carols with a rolled-up newspaper.",
      secret: "Sir Ambrose withdrew this year's gift last week. Without it the home closes in the spring, and you came aboard to plead with him.",
      advice: "You had a quarrel with him over money for the home. Half of third class watched you conduct.",
    },
    {
      id: "lind",
      name: "Dr. Hesper Lind",
      role: "Train Doctor",
      sigil: "HL",
      intro: "The railway's doctor, riding the Aurora tonight. It was Dr. Lind who examined Sir Ambrose and declared the tablets false.",
      statement: "I was in the galley stitching the cook's thumb. He had an argument with a carving knife.",
      truth: "Exactly as you said: in the galley with a needle and thread for the whole halt.",
      secret: "You carry a tin of the very same peppermints in your bag. You have been trying to give up cigarettes.",
      advice: "The mints in your bag will look bad. Your tin is still sealed, and the cook has six stitches to show for your evening.",
    },
    {
      id: "hooke",
      name: "Silas Hooke",
      role: "The Buyer's Agent",
      sigil: "SH",
      intro: "Agent of Imperial Toys, carrying the contract that Sir Ambrose was to sign at nine tomorrow morning.",
      statement: "I was in my compartment dictating letters to the train's stenographer.",
      truth: "Exactly as you said: dictating, door open, for the whole halt.",
      secret: "There is a clause in the contract that lets Imperial buy the firm cheaply from the estate if Sir Ambrose dies before signing. You wrote it. You never thought it would matter.",
      advice: "That clause will look like a motive. The stenographer's notes have the time on every page.",
    },
  ],

  cards: {
    // ── What points at the truth ────────────────────────────────────────────
    "dining-closed": {
      id: "dining-closed",
      title: "The dining car",
      kind: "witness",
      text: "The dining-car steward: “I cleared the last table at 9:24 and locked the car at 9:25 for the crew's supper. Nobody sat in there during the halt. The lamps were out.”",
      lead: "Ask the table: who says they spent the halt in the dining car?",
    },
    chit: {
      id: "chit",
      title: "The last chit of the night",
      kind: "record",
      text: "The last chit from the dining car tonight: “Table 6. One coffee. One tin of Kestrel mints. 9:20.” It is initialled C.W.",
      lead: "Ask Cornelius what time he left the dining car.",
    },
    footprints: {
      id: "footprints",
      title: "Prints in the snow",
      kind: "object",
      text: "In the snow on the valley side of the train: a single line of galosh prints from the end door of Car C to the window of compartment 4 in Car B, and back again. Nobody else walked on that side.",
      lead: "Ask the table: whose compartment is in Car C?",
    },
    galoshes: {
      id: "galoshes",
      title: "Behind the radiator",
      kind: "object",
      text: "Pushed behind the radiator at the end of Car C: a pair of rubber galoshes, soaked through. They have been stuffed with pages torn from The Horological Journal, the clockmakers' magazine, to dry them.",
      lead: "Ask the table: who on this train reads a clockmakers' magazine?",
    },
    "window-latch": {
      id: "window-latch",
      title: "The window catch",
      kind: "object",
      text: "The window of compartment 4 was not forced. Its catch had been taken off from the inside beforehand: four tiny screws stand in a neat row on the sill, and none is scratched. Whoever did it had been in the compartment earlier this evening.",
      lead: "Ask the table: who visited Sir Ambrose in his compartment before nine?",
    },
    mints: {
      id: "mints",
      title: "The false tablets",
      kind: "object",
      text: "The false tablets are Kestrel peppermints, filed round and polished to match the real ones. It is fine, patient work. Kestrel mints are sold in one place on this train: the cigar counter in the dining car.",
      lead: "Ask the table: who bought peppermints tonight?",
    },
    "needle-file": {
      id: "needle-file",
      title: "In the washroom bin",
      kind: "object",
      text: "In the waste bin of the Car C washroom: a needle file and a watchmaker's eyeglass, wrapped in a handkerchief and white with peppermint dust. They are the tools of the clockwork trade.",
      lead: "Ask the table: who aboard works with clockwork?",
    },
    deed: {
      id: "deed",
      title: "The partnership deed",
      kind: "record",
      text: "The partnership deed of Thackeray & Sons, in Sir Ambrose's dispatch case: “Should either partner die while the firm remains unsold, the whole of it passes to the surviving partner.” The sale was to be signed at nine tomorrow morning.",
      lead: "Ask the table: who is Sir Ambrose's partner?",
    },

    // ── What clears the innocent ────────────────────────────────────────────
    "bath-book": {
      id: "bath-book",
      title: "The bath book",
      kind: "record",
      text: "The bath-car attendant's book: “Mrs Fairfax, 9:20 to 9:45.” The attendant sat outside the door heating water the whole time. “She sang. All of it. Twice.”",
      lead: "Ask Beatrix how she spent the halt.",
    },
    "saloon-corner": {
      id: "saloon-corner",
      title: "The corner of the saloon",
      kind: "witness",
      text: "The saloon barman: Nurse Pell took the corner chair at five past nine and did not leave it until Sir Ambrose rose from the card table at ten to ten. “She counted her stitches out loud. It put me off my measures.”",
      lead: "Ask Nurse Pell who was in the saloon car during the halt.",
    },
    "guard-watch": {
      id: "guard-watch",
      title: "The guard's watch",
      kind: "witness",
      text: "The guard: “The girl sat on a mailbag in my van from nine o'clock till ten with my pocket watch in forty pieces. I never took my eyes off it, or her. It keeps perfect time now.” Miss Brass has no ticket.",
      lead: "Ask Tilly where she really spent the halt.",
    },
    "fireman-log": {
      id: "fireman-log",
      title: "The footplate log",
      kind: "record",
      text: "The fireman's log: “9:31 halted, drift on the Kestrel. 9:32 Conductor Brandt down with the lamp at the plough. 9:39 line clear, all aboard.” In the margin: “He held that lamp for me the whole time.”",
      lead: "Ask Otto who was outside in the snow during the halt.",
    },

    // ── What muddies the water ──────────────────────────────────────────────
    "beatrix-letter": {
      id: "beatrix-letter",
      title: "A letter never posted",
      kind: "record",
      text: "In a lady's writing case in Car B, addressed to a friend: “Twenty years of asking my brother for every penny. After tomorrow I shall be free of him, one way or another.”",
      lead: "Ask Beatrix what she meant by “one way or another”.",
    },
    "pell-record": {
      id: "pell-record",
      title: "The nurse's reference",
      kind: "record",
      text: "Folded in the lining of the nurse's bag, a letter from St Jude's Infirmary: “Miss Pell left our service after a patient in her care was given the wrong tablets.”",
      lead: "Ask Nurse Pell why she left her last hospital.",
    },
    "tilly-note": {
      id: "tilly-note",
      title: "The note in his pocket",
      kind: "record",
      text: "In Sir Ambrose's coat pocket, in a young, angry hand: “You wound me up for three years and then threw me away. Watch what happens when the spring lets go. T.B.”",
      lead: "Ask Tilly why she is on this train at all.",
    },

    // ── Extra cast (6–8 players) ────────────────────────────────────────────
    "zora-cards": {
      id: "zora-cards",
      title: "The reading at dinner",
      kind: "witness",
      text: "Half the dining car heard it at dinner. The fortune teller turned over three cards for Sir Ambrose and said: “I am sorry, sir. You will not see the morning.” He laughed and tipped her a sovereign.",
      lead: "Ask Madame Zora how she knew.",
    },
    "zora-galley": {
      id: "zora-galley",
      title: "Palms in the galley",
      kind: "witness",
      text: "The cook: “Madame Zora came into my galley at 9:25 and read every palm in it, mine included. She was still at it when we moved off. She says I shall be rich. I gave her two helpings of pudding.”",
      lead: "Ask Madame Zora who she was with during the halt.",
    },
    "dark-dining": {
      id: "dark-dining",
      title: "Seen along the train",
      kind: "witness",
      text: "From the observation car you can see the whole length of the train on the curve. During the halt every car was lit but one: the dining car's windows were black from end to end.",
      lead: "Ask the table: who could have been sitting in a dark dining car?",
    },
    "quince-iou": {
      id: "quince-iou",
      title: "The IOU",
      kind: "record",
      text: "In Sir Ambrose's wallet: “I owe Sir A. Thackeray nine hundred pounds, to be paid on arrival in the capital. H. Quince, Major.”",
      lead: "Ask Major Quince what he owed Sir Ambrose.",
    },
    scoresheet: {
      id: "scoresheet",
      title: "The scoresheet",
      kind: "record",
      text: "The saloon scoresheet, kept in Sir Ambrose's own hand: an unbroken rubber from 9:05 to 9:50, himself against Major Quince. Beside the 9:35 hand he has written: “Train stopped. Major still losing.”",
      lead: "Ask Major Quince who he was playing during the halt.",
    },
    "sill-snow": {
      id: "sill-snow",
      title: "Snow on the sill",
      kind: "object",
      text: "Inside compartment 4: melted snow on the window sill, a wet patch on the carpet beneath it, and the print of a rubber sole on the step of the berth. Somebody came in from outside.",
      lead: "Ask the table: whose shoes are wet?",
    },
    "merriweather-offer": {
      id: "merriweather-offer",
      title: "A standing offer",
      kind: "record",
      text: "A letter in Sir Ambrose's dispatch case: “Should the Imperial sale fall through for any reason at all, my offer stands, and I shall keep every one of your craftsmen. P. Merriweather.”",
      lead: "Ask Pippa what happens to her offer now.",
    },
    "toy-parade": {
      id: "toy-parade",
      title: "The clockwork parade",
      kind: "witness",
      text: "A governess in the observation car: “Miss Merriweather sat on the floor with the children from the moment we stopped until we moved, winding up tin animals. She did not so much as stand up.”",
      lead: "Ask Pippa where she was when the train stopped.",
    },
    "brandt-boots": {
      id: "brandt-boots",
      title: "Wet boots in the van",
      kind: "object",
      text: "Hanging by the stove in the guard's van at a quarter to ten: Conductor Brandt's greatcoat and boots, dripping melted snow onto the floor.",
      lead: "Ask Otto why his boots are wet.",
    },

    // ── Late arrivals (9–14 players): what points at them, what clears them ─
    "nutt-report": {
      id: "nutt-report",
      title: "A letter to the company",
      kind: "record",
      text: "A carbon copy in Sir Ambrose's dispatch case, dated last month: “I found the attendant of Car B, one Nutt, asleep at his post. I expect him to be dismissed.” Every sleeping-car attendant carries a pass key.",
      lead: "Ask Percy what Sir Ambrose wrote to the railway company.",
    },
    "nutt-bells": {
      id: "nutt-bells",
      title: "The bell board",
      kind: "record",
      text: "Car B's bell board for the halt: 9:32 compartment 2, hot water; 9:35 compartment 7, a blanket; 9:38 compartment 2 again. All three passengers say Nutt came within the minute.",
      lead: "Ask Percy who rang for him during the halt.",
    },
    "lowe-debts": {
      id: "lowe-debts",
      title: "The tailor's bills",
      kind: "record",
      text: "A bundle of unpaid bills in Sir Ambrose's dispatch case, all run up in his name by his nephew. Across the top one he has written: “Not one penny more. Tell him at breakfast.”",
      lead: "Ask Theo what his uncle meant to tell him at breakfast.",
    },
    "lowe-snowman": {
      id: "lowe-snowman",
      title: "The snowman",
      kind: "witness",
      text: "Seen from the observation car, on the platform side of the train: young Mr Lowe and four children built a snowman for the whole of the halt. It is still standing back there, wearing his scarf. The prints by Car B are on the other side.",
      lead: "Ask Theo which side of the train he was on.",
    },
    "volkova-ring": {
      id: "volkova-ring",
      title: "The ring",
      kind: "object",
      text: "In the Countess's jewel case: a plain gold ring engraved “A.T. to I.V., for ever”, and a newspaper cutting, forty years old, of Ambrose Thackeray's wedding to somebody else.",
      lead: "Ask the Countess how long she has known Sir Ambrose.",
    },
    "volkova-reading": {
      id: "volkova-reading",
      title: "Through the wall",
      kind: "witness",
      text: "The passenger in the next compartment: “Her maid read Russian poetry aloud from nine until gone ten. Every time she stopped, the Countess said ‘Again.’ I knocked on the wall twice.”",
      lead: "Ask the Countess who can vouch for her during the halt.",
    },
    "crowe-pledge": {
      id: "crowe-pledge",
      title: "The cancelled gift",
      kind: "record",
      text: "A letter from Sir Ambrose, dated last week, in a clergyman's coat: “There will be no gift to the children's home this year, nor any year hereafter. Do not write again.” Below it, in pencil: “He must be made to see.”",
      lead: "Ask the Reverend what he hoped to make Sir Ambrose see.",
    },
    "crowe-carols": {
      id: "crowe-carols",
      title: "Carols in third class",
      kind: "witness",
      text: "Forty passengers in third class: Reverend Crowe stood on a seat and conducted carols with a rolled-up newspaper from the moment the train stopped until it moved. They got through nine.",
      lead: "Ask the Reverend where he was when the train stopped.",
    },
    "lind-tin": {
      id: "lind-tin",
      title: "The doctor's bag",
      kind: "object",
      text: "In the train doctor's bag, beside a bottle of the very same heart tablets Sir Ambrose took: a tin of Kestrel peppermints.",
      lead: "Ask Dr. Lind what is in the bag besides medicine.",
    },
    "lind-thumb": {
      id: "lind-thumb",
      title: "Six stitches",
      kind: "witness",
      text: "The cook: “I opened my thumb on the carving knife at 9:28. Dr. Lind put six stitches in it, right there in the galley, and did not finish bandaging till we were moving again.” The tin of mints in the doctor's bag is still sealed.",
      lead: "Ask Dr. Lind who was in the galley during the halt.",
    },
    "hooke-clause": {
      id: "hooke-clause",
      title: "Clause nineteen",
      kind: "record",
      text: "Clause nineteen of the Imperial contract: “Should the seller die before signing, Imperial Toys may purchase the firm from his estate at one half of the agreed price.” The clause is in the agent's own handwriting.",
      lead: "Ask Silas who gains if the contract is never signed.",
    },
    "hooke-dictation": {
      id: "hooke-dictation",
      title: "The stenographer's pad",
      kind: "record",
      text: "The train stenographer's shorthand pad, a clock time at the head of every page: 9:26, 9:30, 9:34, 9:38, 9:42. Four letters and a telegram, all dictated by Mr Hooke without a pause.",
      lead: "Ask Silas what he was doing during the halt.",
    },

    // ── Extra exhibits for large tables ─────────────────────────────────────
    "pill-count": {
      id: "pill-count",
      title: "The chemist's bottle",
      kind: "object",
      text: "The chemist's bottle in the nurse's bag was sealed at the pharmacy with sixty tablets. Counting the doses given since, exactly the right number remain. The real tablets that went into the case at nine have vanished with whoever took them.",
      lead: "Ask the table: who has two heart tablets they should not have?",
    },
    "visit-log": {
      id: "visit-log",
      title: "The corridor log",
      kind: "record",
      text: "The Car B corridor log for this evening lists two callers at compartment 4 before it was locked: “8:50, the gentleman partner, five minutes, raised voices. 9:00, the nurse.”",
      lead: "Ask Cornelius what he and Sir Ambrose argued about at ten to nine.",
    },
    "sale-terms": {
      id: "sale-terms",
      title: "The terms of sale",
      kind: "record",
      text: "The Imperial contract, page two: the Thackeray workshop is to close within the month and every craftsman is to be let go. The junior partner is to receive two hundred pounds “in full settlement”.",
      lead: "Ask the table: who loses most if the sale goes through?",
    },
    "beatrix-ticket": {
      id: "beatrix-ticket",
      title: "The settlement",
      kind: "record",
      text: "In a lady's handbag: a ticket onward to Paris, and a note from Sir Ambrose: “B. You shall have five thousand out of the sale money, the day it is paid. Not before.” No sale, no settlement.",
      lead: "Ask Beatrix what she was promised out of the sale.",
    },
    "tilly-rehire": {
      id: "tilly-rehire",
      title: "A note to himself",
      kind: "record",
      text: "On Sir Ambrose's bedside pad, written tonight: “Take the Brass girl back on Monday. Best hands in the shop. Was too hasty.”",
      lead: "Ask Tilly what she wanted from Sir Ambrose.",
    },
    journal: {
      id: "journal",
      title: "The torn magazine",
      kind: "object",
      text: "In the luggage rack of a Car C compartment: this month's Horological Journal with its middle pages torn out. The address label reads “The Partners' Office, Thackeray & Sons.”",
      lead: "Ask the table: whose magazine has pages missing?",
    },
  },

  // Every core card (the first fifteen above) is dealt at every player count.
  // Nobody holds a card whose main job is to clear themselves, and the culprit
  // holds no line of proof.
  deals: {
    5: {
      wickes: CULPRIT_HAND,
      beatrix: ["dining-closed", "guard-watch", "footprints"],
      pell: ["galoshes", "fireman-log", "deed"],
      tilly: ["chit", "bath-book", "needle-file"],
      brandt: ["mints", "saloon-corner", "window-latch"],
    },
    6: {
      wickes: CULPRIT_HAND,
      beatrix: ["dining-closed", "guard-watch", "footprints"],
      pell: ["galoshes", "fireman-log", "zora-galley"],
      tilly: ["chit", "bath-book", "needle-file"],
      brandt: ["mints", "saloon-corner", "zora-cards"],
      zora: ["window-latch", "dark-dining", "deed"],
    },
    7: {
      wickes: CULPRIT_HAND,
      beatrix: ["dining-closed", "guard-watch", "footprints"],
      pell: ["galoshes", "fireman-log", "zora-galley"],
      tilly: ["chit", "bath-book", "needle-file"],
      brandt: ["mints", "saloon-corner", "scoresheet"],
      zora: ["window-latch", "dark-dining", "quince-iou"],
      quince: ["deed", "sill-snow", "zora-cards"],
    },
    8: DEAL_8,
    ...largeTableDeals(),
  },

  narration: {
    lobby: [
      "Welcome aboard the Aurora Express.",
      "Somewhere on the mountain tonight, one of you will do something unforgivable, and the rest of you must work out who before the train gets in.",
      "Everyone needs their own phone. When all passengers are aboard, the host will start the game.",
    ],
    briefing: [
      "The Aurora Express runs overnight across the mountains. Aboard is Sir Ambrose Thackeray, the great toymaker, on his way to sell his firm.",
      "Sir Ambrose had a weak heart. Every night at ten, he took one tablet from a silver case.",
      "Tonight he took his tablet as usual. By half past eleven he was dead in his berth. The tablets in the case were fakes.",
      "His door was locked, and his corridor was watched. Somebody came in by the window, while the train stood still in the snow, between nine thirty-one and nine forty. One of you did it.",
      "Now, quietly. Read the case on your screen. Then open your secret card. Keep it to yourself.",
      "When you know who you are, and what you are hiding, tap Ready.",
    ],
    interviews: [
      "Phones down. Eyes up.",
      "Go around the table. Introduce yourself in character, and say where you were while the train stood still.",
      "Then question each other. Innocent passengers must tell the truth about what they saw, though they may be shy about their own secrets.",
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
      "Who switched the tablets? Vote in secret. You cannot vote for yourself, and your vote locks the moment you cast it.",
    ],
    runoff: ["The table is split. It is a tie.", "Vote again, between the tied suspects only. Another tie, and the culprit walks free."],
    revealCaught: ["The table has spoken. And the table was right.", "{culprit}, played by {player}, switched the tablets."],
    revealEscaped: [
      "The table has spoken. And the table was wrong.",
      "The real culprit was {culprit}, played by {player}, who steps off the Aurora Express at dawn a free soul.",
    ],
  },

  culpritBrief: {
    truth:
      "You did it. The sale would have closed the workshop you built and paid you off with two hundred pounds; but under the partnership deed, if Sir Ambrose died before signing, the whole firm became yours. At 8:50 you called on him to argue, and while he looked for his spectacles you took the catch off his window. At 9:20 you bought a tin of mints and filed two of them into tablets. When the train halted you put on galoshes, climbed down from Car C, walked along the snow to his window, switched the tablets and climbed back.",
    dangers:
      "What can sink you: the dining car was locked and dark from 9:25, and your chit shows you left at 9:20 with a tin of mints; a line of galosh prints runs from Car C to his window; your wet galoshes are behind a radiator, stuffed with pages of your own magazine; your file is in the washroom bin; the window catch was removed by a craftsman; and the partnership deed names you. You don't know who holds which.",
    advice:
      "Your statement is on the record, so stand by it. Give the table a better story: a sister who wanted to be free of him, a nurse with a bad reference, a sacked apprentice with the same tools as you. Only what reaches the Evidence Board is proven.",
  },

  solution: {
    culpritId: "wickes",
    headline: "Cornelius Wickes switched the tablets.",
    motive:
      "The sale to Imperial Toys would have closed the Thackeray workshop within a month and paid Cornelius Wickes two hundred pounds for thirty years of work. But the partnership deed said that if either partner died while the firm was still unsold, the whole of it passed to the other. Sir Ambrose was due to sign at nine in the morning.",
    method:
      "At 8:50 Wickes called on Sir Ambrose and, with a clockmaker's fingers, took the catch off the compartment window. At 9:20 he bought a tin of peppermints and filed two of them into tablets in the Car C washroom. When the train halted he pulled on galoshes, climbed down on the valley side, walked along the snow to the window of compartment 4, switched the tablets in the silver case and climbed back the way he came.",
    timeline: [
      { time: "8:50", text: "Wickes calls on Sir Ambrose in compartment 4. They argue about the sale. Wickes quietly removes the window catch." },
      { time: "9:00", text: "Nurse Pell fills the silver case with real tablets." },
      { time: "9:05", text: "Sir Ambrose locks his door and goes to the saloon. He plays cards with Major Quince; Nurse Pell knits in the corner." },
      { time: "9:20", text: "In the dining car, Wickes pays for a coffee and a tin of Kestrel mints and leaves. Beatrix goes in to her bath." },
      { time: "9:25", text: "The dining car is locked and dark. In the Car C washroom, Wickes files two mints into tablets." },
      { time: "9:31", text: "The train halts. Otto goes forward with a lamp. Wickes pulls on his galoshes and climbs down from Car C on the valley side." },
      { time: "9:34", text: "Wickes climbs in at the window of compartment 4 and switches the tablets in the silver case." },
      { time: "9:38", text: "Wickes is back aboard. He hides the galoshes behind a radiator, stuffed with pages from his magazine, and drops his file in the washroom bin." },
      { time: "9:40", text: "The train moves on." },
      { time: "9:55", text: "Sir Ambrose takes his ten o'clock tablet. It is a peppermint." },
    ],
    proof: [
      {
        title: "The empty dining car",
        cardIds: ["dining-closed", "chit", "dark-dining"],
        text: "Wickes said he sat over his coffee in the dining car until the train moved. The steward locked that car at 9:25, it stood dark through the halt, and the last chit of the night shows Wickes settling up at 9:20.",
      },
      {
        title: "The walk in the snow",
        cardIds: ["footprints", "galoshes", "journal"],
        text: "One line of prints runs from Car C to the window of compartment 4 and back. The galoshes that made them were hidden in Car C, stuffed with pages from the clockmakers' magazine delivered to the partners' office.",
      },
      {
        title: "The window",
        cardIds: ["window-latch", "sill-snow", "visit-log"],
        text: "The window was not forced. Its catch was unscrewed from inside, neatly, by someone who had been in the compartment before it was locked. Only two people called: the nurse, and Sir Ambrose's partner.",
      },
      {
        title: "The peppermints",
        cardIds: ["mints", "needle-file"],
        text: "The false tablets were peppermints filed to shape with a clockmaker's needle file, found in the Car C washroom. The mints came from the dining-car counter, where Wickes bought a tin at 9:20.",
      },
      {
        title: "The deed",
        cardIds: ["deed", "sale-terms"],
        text: "The sale would have ended the workshop and left Wickes with two hundred pounds. If Sir Ambrose died before signing, the deed gave Wickes everything.",
      },
    ],
    cleared: [
      {
        characterId: "beatrix",
        cardIds: ["bath-book", "beatrix-ticket"],
        text: "Beatrix meant to be free of her brother by leaving for Paris, on a settlement he would pay only once the sale went through. She needed him alive, and she was in the bath, singing, for the whole halt.",
      },
      {
        characterId: "pell",
        cardIds: ["saloon-corner", "pill-count"],
        text: "The old mistake at St Jude's was a doctor's, and Nurse Pell took the blame. Tonight she filled the case correctly in front of Sir Ambrose and never left her corner of the saloon.",
      },
      {
        characterId: "tilly",
        cardIds: ["guard-watch", "tilly-rehire"],
        text: "Tilly has the same tools and a temper, but she spent the halt in the guard's van with a watch in forty pieces. Sir Ambrose had already decided to take her back.",
      },
      {
        characterId: "brandt",
        cardIds: ["fireman-log"],
        text: "Otto's boots were wet because he stood at the snowplough holding a lamp for the fireman, at the far end of the train, for the whole halt.",
      },
      {
        characterId: "zora",
        cardIds: ["zora-galley"],
        text: "Madame Zora tells every rich old man he will not see the morning. She spent the halt reading palms in the galley for pudding.",
      },
      {
        characterId: "quince",
        cardIds: ["scoresheet"],
        text: "Major Quince owed nine hundred pounds, and was busy losing more of it to Sir Ambrose himself across the card table.",
      },
      {
        characterId: "merriweather",
        cardIds: ["toy-parade"],
        text: "Pippa's offer did stand to gain, but she spent the halt on the observation-car floor winding up tin animals for the children.",
      },
      {
        characterId: "nutt",
        cardIds: ["nutt-bells"],
        text: "Percy had a pass key and a grievance, but the bell board has him answering calls in his own corridor every three minutes.",
      },
      {
        characterId: "lowe",
        cardIds: ["lowe-snowman"],
        text: "Theo was out in the snow, on the other side of the train, building a snowman in front of an audience.",
      },
      {
        characterId: "volkova",
        cardIds: ["volkova-reading"],
        text: "The Countess kept his ring for forty years and wanted only to be recognised. Her neighbour heard poetry through the wall all evening.",
      },
      {
        characterId: "crowe",
        cardIds: ["crowe-carols"],
        text: "The Reverend came to plead for the children's home, not to harm anyone. Forty people watched him conduct nine carols.",
      },
      {
        characterId: "lind",
        cardIds: ["lind-thumb"],
        text: "The doctor's tin of mints was still sealed, and the cook's thumb has six fresh stitches in it.",
      },
      {
        characterId: "hooke",
        cardIds: ["hooke-dictation"],
        text: "Silas wrote the clause as a lawyer's habit. The stenographer's pad has him dictating through every minute of the halt.",
      },
    ],
    epilogue:
      "At the terminus the police found two real heart tablets in a clockmaker's waistcoat pocket. Miss Merriweather bought the firm, kept the workshop open, and put Tilly Brass in charge of it.",
  },
};
