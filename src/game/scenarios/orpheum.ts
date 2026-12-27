import "server-only";
import type { Scenario } from "./types";

// CURTAIN DOWN AT THE ORPHEUM
// One fixed solution. Every card is a true fact; the culprit's only lies are
// spoken ones. This file is server-only: nothing here reaches a browser except
// through src/game/view.ts.

const CULPRIT_HAND = ["understudy-gown", "row-note", "pearl-will"];

const DEAL_8: Record<string, string[]> = {
  hugo: CULPRIT_HAND,
  tabby: ["cue-sheet", "crown-slip", "gideon-seat"],
  dorian: ["syrup-bottle", "gown-hem", "gideon-notebook"],
  pearl: ["box-calls", "curtain-jam", "critic-note"],
  felix: ["bar-gap", "tabby-phone", "sol-bridge"],
  gideon: ["wet-rail", "manuscript", "winnie-till"],
  sol: ["pass-door", "winnie-takings", "box-silhouette"],
  winnie: ["paint-script", "sol-overalls", "notes-unissued"],
};

// Characters nine to fourteen each bring three cards into play: a true fact
// that points at them, the fact that clears them, and one extra.
const LATE_ARRIVALS: { id: string; suspicion: string; alibi: string; extra: string }[] = [
  { id: "tull", suspicion: "tull-letter", alibi: "tull-book", extra: "tea-cup" },
  { id: "celeste", suspicion: "celeste-telegram", alibi: "celeste-queue", extra: "bar-coffee" },
  { id: "pryce", suspicion: "pryce-policy", alibi: "pryce-box", extra: "paint-tin" },
  { id: "nell", suspicion: "nell-flowers", alibi: "nell-props", extra: "cordelia-letter" },
  { id: "pym", suspicion: "pym-pastilles", alibi: "pym-faint", extra: "tabby-offer" },
  { id: "rosie", suspicion: "rosie-deed", alibi: "rosie-pages", extra: "dorian-contract" },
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
      deal.tabby = deal.tabby.map((c) => (c === "gideon-seat" ? x.alibi : c));
      deal.dorian = deal.dorian.map((c) => (c === "gideon-notebook" ? x.suspicion : c));
      deal[x.id] = ["gideon-seat", "gideon-notebook", x.extra];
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

export const orpheum: Scenario = {
  id: "orpheum",
  title: "Curtain Down at the Orpheum",
  teaser:
    "Closing night at a grand old theatre. The leading lady drinks her honey tea at the interval and never finishes Act Two. Someone in the building stirred in the one thing she could not touch.",
  spoilerNote:
    "This case has one solution. Anyone who has already seen the reveal knows the answer, so play it with people who haven't.",
  minPlayers: 5,
  maxPlayers: 14,
  victim: "Dame Vivian Lark",
  accusationPrompt: "Who spiked the tea?",
  opening: [
    "Tonight is the last night of “The Glass Orchard”, and the last night of the Orpheum Theatre itself. After forty years, Dame Vivian Lark, its owner and its star, is ringing down the curtain for good.",
    "Everyone in the building knows the one rule of Vivian's kitchen: no almonds, ever. A single spoonful could stop her heart. It is printed on a card above every kettle backstage.",
    "At the interval she drank a cup of her honey tea and was perfectly well. Twenty minutes later she drank another. Seven minutes into Act Two she faltered, was helped into the wings, and could not be revived. Her flask smelled of almonds.",
  ],
  timeline: [
    { time: "8:45", text: "In Vivian's dressing room, her dresser brews the usual flask of honey tea." },
    { time: "8:48", text: "Act One ends. Vivian drinks a cup from the flask in her dressing room and is perfectly well." },
    { time: "8:50", text: "The interval begins. Vivian goes down to the green room to greet the theatre's patrons. By tradition a star's door is never locked; the flask stands on her table." },
    { time: "9:10", text: "Vivian returns, changes, and drinks a second cup." },
    { time: "9:15", text: "The curtain rises on Act Two." },
    { time: "9:22", text: "Vivian falters on stage and is helped into the wings. Nothing can be done." },
  ],
  keyQuestion:
    "The first cup was harmless and the second was not. So the almond went into the flask while Vivian was in the green room, between 8:50 and 9:10. No stranger came backstage tonight: the stage door is watched and the door from the auditorium is kept locked. It was one of you. Where were you during the interval?",

  characters: [
    {
      id: "hugo",
      name: "Hugo Marchetti",
      role: "Director",
      sigil: "HM",
      intro: "Writer and director of “The Glass Orchard”, the play that made his name fifteen years ago. Famous for the rehearsal notes he scribbles in green ink.",
      statement: "I spent the interval up in the lighting box with my notes, getting Act Two ready.",
      truth: "You went up to the lighting box at the interval to go through your notes with the operator.",
      secret: "You have not written a word worth staging in fifteen years, and you live in dread of someone saying so out loud.",
      advice: "Your statement is on the record. If someone pokes at it, explain it calmly.",
    },
    {
      id: "tabby",
      name: "Tabitha Quill",
      role: "Understudy",
      sigil: "TQ",
      intro: "Vivian's understudy for two years. Knows every line of the leading part and has never once been allowed to speak them on stage.",
      statement: "I was at the stage-door telephone for the whole interval, calling home.",
      truth: "Exactly as you said: in the telephone kiosk by the stage door, on a long-distance call to your mother, until the five-minute bell.",
      secret: "You have signed with a rival company and start as their leading lady next month. You were telling your mother the news. Nobody here knows you are leaving.",
      advice: "People will say you had the most to gain from an empty stage. You didn't need Vivian's part: you already have a better one. Decide when to say so.",
    },
    {
      id: "dorian",
      name: "Dorian Vane",
      role: "Leading Man",
      sigil: "DV",
      intro: "Vivian's co-star: handsome, vain, and furious that she cut his best speech in the final week.",
      statement: "I was lying down in my dressing room with the light off. I always do at the interval.",
      truth: "You were not in your dressing room. You slipped out through the scene dock to the Crown and Anchor across the lane, to meet a film producer.",
      secret: "At the pub you signed a film contract that breaks your contract with the Orpheum. You also pushed an angry note under Vivian's door before the show. You meant you would walk out, nothing worse.",
      advice: "Your statement is a fib and someone may be able to prove it. The truth is embarrassing, but it puts you outside the building at the one time that matters.",
    },
    {
      id: "pearl",
      name: "Pearl Odell",
      role: "Vivian's Dresser",
      sigil: "PO",
      intro: "Vivian's dresser for twenty years. Pearl brews the honey tea, and has brewed every flask of it since the day she was hired.",
      statement: "I made the tea at 8:45, same as always. Then I was in wardrobe mending the torn gown until the bell.",
      truth: "Exactly as you said. Vivian tore her hem on stage at the end of Act One, and you sat in wardrobe hand-stitching it for the whole interval.",
      secret: "Vivian told you last week what is in her will: her jewels, and five hundred pounds, to you. You have told nobody, because you know how it would look.",
      advice: "You made the tea, so people will look at you first. Remind them the first cup was harmless, and ask who could have reached the flask after 8:50.",
    },
    {
      id: "felix",
      name: "Felix Crumb",
      role: "Stage Manager",
      sigil: "FC",
      intro: "Runs the show from the prompt desk: every cue, every key, every door backstage. When the Orpheum closes tonight, he is out of work.",
      statement: "I was on stage running the scene change, in front of half the audience. The curtain stuck.",
      truth: "Exactly as you said. The house curtain jammed half-way, and you ran the whole Act Two change in full view of the stalls.",
      secret: "You lost your flat in the spring and have been living in the theatre's attic ever since. Tomorrow you have nowhere to go.",
      advice: "You carry the keys, so expect questions. Hundreds of people watched you for the whole interval. Ask who else has a key to anything.",
    },
    {
      id: "gideon",
      name: "Gideon Frost",
      role: "Theatre Critic",
      sigil: "GF",
      intro: "Critic of the Evening Courier. His feud with Vivian has run for twenty years and sold a great many newspapers.",
      statement: "I never left my seat. Row F on the aisle, writing up Act One.",
      truth: "Exactly as you said: in your aisle seat for the whole interval, filling your notebook.",
      secret: "The feud is an act. You and Vivian cooked it up over supper twenty years ago, and tonight's review was going to be the kindest you have ever written.",
      advice: "Your notebook has some sharp lines in it that will look bad out of context. Explain them before somebody else does.",
    },
    {
      id: "sol",
      name: "Sol Hartigan",
      role: "Scenic Painter",
      sigil: "SH",
      intro: "Painted every flat and backdrop at the Orpheum for thirty years. Tonight he was still painting: a green arch for the closing party.",
      statement: "I was up on the fly floor touching up the moon for Act Two. I never came down.",
      truth: "Exactly as you said: up the long ladder to the fly floor, repainting the moon, with the flyman holding the ladder.",
      secret: "You have been quietly taking the Orpheum's old backdrops home, one roll at a time, so they are not burned when the building is sold.",
      advice: "You are covered in green paint tonight and people will notice. Tell them where you painted, and when.",
    },
    {
      id: "winnie",
      name: "Winnie Applegate",
      role: "House Manager",
      sigil: "WA",
      intro: "Runs everything on the audience's side of the curtain: box office, ushers, ices. Forty years in the building, starting as a programme girl.",
      statement: "I was at the ice-cream kiosk in the foyer. We sold out, there was a queue to the doors.",
      truth: "Exactly as you said: serving ices in the foyer for the whole interval, with the till ringing.",
      secret: "The box office is forty pounds short this month because you lent it to an usher whose child was ill. Vivian had noticed and wanted a word.",
      advice: "The missing forty pounds will come up. Say what it was for, and point to the queue you were serving.",
    },
    {
      id: "tull",
      name: "Barnaby Tull",
      role: "Stage Doorkeeper",
      sigil: "BT",
      intro: "Keeper of the stage door for twenty-six years. Nobody gets backstage without passing his little window.",
      statement: "I was in my lodge at the stage door. Closing night: telegrams and flowers every two minutes.",
      truth: "Exactly as you said: in your lodge, signing for deliveries all through the interval.",
      secret: "You wrote Vivian a bitter letter last month about your pension. You regret every word of it.",
      advice: "Your letter may turn up. Own it, and point to your delivery book.",
    },
    {
      id: "celeste",
      name: "Celeste Dumont",
      role: "Rival Star",
      sigil: "CD",
      intro: "The other great actress of her generation, in the audience tonight in a very large hat. She and Vivian have been competing for the same parts since drama school.",
      statement: "I was in the foyer signing programmes. One's public does not let one sit down.",
      truth: "Exactly as you said: in the foyer signing autographs for the whole interval.",
      secret: "You came tonight to ask Vivian to do one last play with you, the two of you together. You never got to ask.",
      advice: "Your telegrams to Vivian are famous for their claws. Explain that it was how the two of you said hello.",
    },
    {
      id: "pryce",
      name: "Monty Pryce",
      role: "Producer",
      sigil: "MP",
      intro: "The man whose money has kept the Orpheum open. Cheerful, loud, and insured against everything.",
      statement: "I was in the royal box with the Mayor, where everybody could see me. Ask anyone.",
      truth: "Exactly as you said: in the royal box with the Mayor for the whole interval.",
      secret: "You are nearly bankrupt. The Orpheum has cost you everything, and you have been hiding it behind good suits.",
      advice: "You hold an insurance policy on Vivian and it will look dreadful. Say so before someone finds it.",
    },
    {
      id: "nell",
      name: "Nell Harker",
      role: "Assistant Stage Manager",
      sigil: "NH",
      intro: "Seventeen and on her first job: she sets the props, gives the calls and runs every errand backstage.",
      statement: "I took flowers up to Dame Vivian's door, then I was at the props table checking Act Two.",
      truth: "Exactly as you said. You knocked, got no answer, left the flowers outside the door and went straight to the props table.",
      secret: "You dropped Vivian's favourite prop teacup last week and swapped in a copy from a junk shop. She never noticed.",
      advice: "You were at Vivian's door during the interval, so say so first. You did not go in.",
    },
    {
      id: "pym",
      name: "Dr. Silas Pym",
      role: "House Doctor",
      sigil: "SP",
      intro: "The theatre's doctor, in his free seat in the dress circle as on every first and last night. He has known about Vivian's allergy for thirty years.",
      statement: "A lady fainted in the dress circle as the interval began. I was with her until the bell.",
      truth: "Exactly as you said: kneeling in the dress-circle aisle with a fainting patient for the whole interval.",
      secret: "You have a tin of almond pastilles in your coat pocket. You eat them through every performance and always keep them well away from Vivian.",
      advice: "The pastilles will raise eyebrows. Show that the tin is full, and name the usher who stood beside you.",
    },
    {
      id: "rosie",
      name: "Rosalind Hale",
      role: "Vivian's Niece",
      sigil: "RH",
      intro: "Vivian's niece and only family, a music student. She turns pages for the pianist at every performance.",
      statement: "I was in the orchestra pit turning pages. We play right through the interval.",
      truth: "Exactly as you said: on the stool beside the pianist, turning pages for the whole interval.",
      secret: "You know the Orpheum is to be yours, and you had begged your aunt not to close it. You argued about it this afternoon.",
      advice: "You inherit the building and people will count that against you. Point to the pit: the whole stalls could see you.",
    },
  ],

  cards: {
    // ── What points at the truth ────────────────────────────────────────────
    "cue-sheet": {
      id: "cue-sheet",
      title: "The lighting cue sheet",
      kind: "record",
      text: "Pencilled in the margin of tonight's cue sheet by the lighting operator: “8:52 notes done. Had the box to myself after that, did the crossword. 9:09 standing by for Act Two.”",
      lead: "Ask the table: who says they spent the interval in the lighting box?",
    },
    "box-calls": {
      id: "box-calls",
      title: "The prompt-desk slate",
      kind: "record",
      text: "Chalked on the slate by the prompt-desk telephone, in the call-boy's hand: “Rang lighting box for the director 8:58. Not there. Rang again 9:03. Not there.”",
      lead: "Ask Hugo who he spoke to during the interval.",
    },
    "syrup-bottle": {
      id: "syrup-bottle",
      title: "The bottle in the fire bucket",
      kind: "object",
      text: "In the sand of the fire bucket at the foot of the dressing-room stairs: a bottle of almond syrup with the circle bar's label, a third gone. It is wrapped in a torn page of rehearsal notes in green ink.",
      lead: "Ask the table: who has pages of notes in green ink?",
    },
    "bar-gap": {
      id: "bar-gap",
      title: "The circle bar",
      kind: "witness",
      text: "The circle barman: the almond syrup was on the counter when the interval began and gone by nine. He left the bar once, at 8:54, to fetch milk from the cold room for a coffee. He was away two minutes.",
      lead: "Ask the table: who was on the audience's side of the curtain at 8:54?",
    },
    "wet-rail": {
      id: "wet-rail",
      title: "The wet stair rail",
      kind: "object",
      text: "The rail of the dressing-room stairs was painted green at 8:40 for the closing party, with a WET PAINT sign hung on it. During the interval someone gripped it anyway: one smeared handprint, half-way up.",
      lead: "Ask the table to show their hands and cuffs.",
    },
    "paint-script": {
      id: "paint-script",
      title: "The director's script",
      kind: "object",
      text: "The director's own copy of the script, on the desk in the lighting box: a thumbprint in fresh green paint on the cover, still tacky.",
      lead: "Ask Hugo where in the building he touched wet paint.",
    },
    "pass-door": {
      id: "pass-door",
      title: "The pass door",
      kind: "object",
      text: "The pass door is the only way from the auditorium to backstage. The stage manager locked it at 8:50. At 9:10 it was found unlocked. Three keys exist: the stage manager's, on his belt; the front-of-house key, sealed in the box-office safe; and the director's.",
      lead: "Ask the table: who came through the pass door during the interval?",
    },
    manuscript: {
      id: "manuscript",
      title: "The manuscript in the trunk",
      kind: "record",
      text: "At the bottom of Vivian's costume trunk: a handwritten play called “The Glass Orchard”, complete, signed by her late sister Cordelia Lark. It is dated seventeen years ago, two years before the play was first staged.",
      lead: "Ask the table: who wrote “The Glass Orchard”?",
    },

    // ── What clears the innocent ────────────────────────────────────────────
    "tabby-phone": {
      id: "tabby-phone",
      title: "The telephone ticket",
      kind: "record",
      text: "The exchange's ticket for the stage-door kiosk: one long-distance call to a Mrs Quill of Whitby, 8:51 to 9:09. The operator stayed on the line: “The young lady never stopped talking.”",
      lead: "Ask Tabitha who she was calling, and why it took the whole interval.",
    },
    "crown-slip": {
      id: "crown-slip",
      title: "The slip from the Crown",
      kind: "record",
      text: "A bar slip from the Crown and Anchor, across the lane: two brandies at 8:56, signed “D. Vane, on account.” The landlord: “He sat in the snug with a gentleman in a camel coat until the five-minute bell.”",
      lead: "Ask Dorian where he really spent the interval.",
    },
    "gown-hem": {
      id: "gown-hem",
      title: "The mended gown",
      kind: "object",
      text: "Vivian's gown tore at the hem on stage at 8:48; the whole house saw it. By 9:10 it hung mended in wardrobe: four feet of hem in tiny hand stitches. That is twenty minutes' work for the fastest needle in the building, which is Pearl Odell's.",
      lead: "Ask Pearl what she did after she made the tea.",
    },
    "curtain-jam": {
      id: "curtain-jam",
      title: "The jammed curtain",
      kind: "witness",
      text: "The house curtain stuck half-way down at the interval. From 8:50 to 9:08 three hundred people in the stalls watched Felix Crumb run the scene change. He got a round of applause.",
      lead: "Ask Felix who else carries keys backstage.",
    },

    // ── What muddies the water ──────────────────────────────────────────────
    "understudy-gown": {
      id: "understudy-gown",
      title: "The second gown",
      kind: "object",
      text: "Hanging in wardrobe before the curtain even rose: a copy of the leading lady's Act Two gown, cut to the understudy's measurements, pressed and ready. Pinned to it, a label: “T.Q. Tonight?”",
      lead: "Ask Tabitha what she expected to be wearing tonight.",
    },
    "row-note": {
      id: "row-note",
      title: "The note under the door",
      kind: "record",
      text: "Pushed under Vivian's dressing-room door before the show: “Cut my speech again and it will be the last thing you ever do in this theatre. D.”",
      lead: "Ask Dorian what he and Vivian quarrelled about this week.",
    },
    "pearl-will": {
      id: "pearl-will",
      title: "The will in the dressing case",
      kind: "record",
      text: "Vivian's will, folded in her dressing case: her jewels and five hundred pounds “to my dresser, who has brewed every flask of tea I have drunk for twenty years.”",
      lead: "Ask Pearl who made tonight's tea.",
    },

    // ── Extra cast (6–8 players) ────────────────────────────────────────────
    "gideon-notebook": {
      id: "gideon-notebook",
      title: "The critic's notebook",
      kind: "record",
      text: "The critic's notebook, open on his seat. Tonight's page begins: “After twenty years, Lark finally gets what she deserves.”",
      lead: "Ask Gideon what he thinks Vivian deserved.",
    },
    "gideon-seat": {
      id: "gideon-seat",
      title: "Row F, on the aisle",
      kind: "witness",
      text: "The programme seller on the stalls aisle: Mr Frost of the Courier did not leave seat F1 for one moment of the interval. She had to ask him twice to move his feet.",
      lead: "Ask Gideon what he was writing through the interval.",
    },
    "critic-note": {
      id: "critic-note",
      title: "A note for the Courier",
      kind: "record",
      text: "In Vivian's hand, left at the box office for the gentleman from the Courier: “Stay after the curtain. I will tell you who really wrote this play, and I can prove it.”",
      lead: "Ask the table: what was Vivian going to say after the curtain?",
    },
    "sol-overalls": {
      id: "sol-overalls",
      title: "Green to the elbows",
      kind: "witness",
      text: "Half the company noticed it: Sol Hartigan went about all evening with wet green paint on both hands, both cuffs and one ear.",
      lead: "Ask Sol what he was painting tonight, and where.",
    },
    "sol-bridge": {
      id: "sol-bridge",
      title: "The moon on the fly floor",
      kind: "witness",
      text: "The flyman: from the interval bell to the five-minute call he stood holding the long ladder while Hartigan repainted the Act Two moon, forty feet up. “He never came down, and I never let go.”",
      lead: "Ask Sol how long it takes to paint a moon.",
    },
    "box-silhouette": {
      id: "box-silhouette",
      title: "Seen from the stalls",
      kind: "witness",
      text: "Seen from the stalls: for most of the interval the lighting-box window showed one figure at the desk, head down, pencil in hand. One figure, not two.",
      lead: "Ask the table: how many people were meant to be in the lighting box?",
    },
    "winnie-takings": {
      id: "winnie-takings",
      title: "The box-office book",
      kind: "record",
      text: "The box-office book is forty pounds short this month. Clipped to the page, in Vivian's hand: “W. See me after the show tonight. This cannot go on.”",
      lead: "Ask Winnie what Vivian wanted to see her about.",
    },
    "winnie-till": {
      id: "winnie-till",
      title: "The ice-cream till",
      kind: "record",
      text: "The till roll from the foyer ice-cream kiosk: sixty-one sales between 8:50 and 9:10, never more than half a minute apart. Only Mrs Applegate has the key to that till.",
      lead: "Ask Winnie who was serving in the foyer.",
    },
    "notes-unissued": {
      id: "notes-unissued",
      title: "The director's notepad",
      kind: "object",
      text: "The director's notepad lies in the lighting box, green ink, tonight's date. The top sheet has been torn off, leaving a ragged half. Tonight's notes had not been handed to anyone.",
      lead: "Ask Hugo what happened to the top page of his notes.",
    },

    // ── Late arrivals (9–14 players): what points at them, what clears them ─
    "tull-letter": {
      id: "tull-letter",
      title: "The doorkeeper's letter",
      kind: "record",
      text: "In Vivian's desk, dated last month: “Twenty-six years on your door and not a penny of pension. You will be sorry for this, madam. B. Tull.”",
      lead: "Ask Barnaby what he wrote to Vivian last month.",
    },
    "tull-book": {
      id: "tull-book",
      title: "The delivery book",
      kind: "record",
      text: "The stage-door delivery book for the interval: telegrams and flowers at 8:51, 8:53, 8:56, 8:59, 9:02, 9:05 and 9:08. Each line is signed by Tull and countersigned by a different messenger.",
      lead: "Ask Barnaby who came to the stage door during the interval.",
    },
    "celeste-telegram": {
      id: "celeste-telegram",
      title: "The telegram",
      kind: "record",
      text: "Pinned to Vivian's mirror, delivered this afternoon: “BREAK A LEG DARLING. PREFERABLY BOTH. CELESTE.”",
      lead: "Ask Celeste what she and Vivian really thought of each other.",
    },
    "celeste-queue": {
      id: "celeste-queue",
      title: "The autograph queue",
      kind: "witness",
      text: "The Courier's photographer took eleven plates in the foyer between 8:50 and 9:10. Miss Dumont is in every one, pen in hand, with a queue of programmes in front of her.",
      lead: "Ask Celeste where she spent the interval.",
    },
    "pryce-policy": {
      id: "pryce-policy",
      title: "The insurance policy",
      kind: "record",
      text: "In the producer's office safe: a policy taken out three months ago, paying ten thousand pounds to M. Pryce “should the leading lady be unable to complete the run.”",
      lead: "Ask Monty what he gains if a show closes early.",
    },
    "pryce-box": {
      id: "pryce-box",
      title: "The royal box",
      kind: "witness",
      text: "The Mayor's chauffeur, waiting at the back of the royal box: Mr Pryce sat beside the Mayor for the whole interval, telling one long story about a racehorse. Neither of them stood up.",
      lead: "Ask Monty who he sat with tonight.",
    },
    "nell-flowers": {
      id: "nell-flowers",
      title: "Flowers at the door",
      kind: "witness",
      text: "A dresser on the landing saw the girl from stage management standing at Vivian's dressing-room door at about 8:55, alone, with her hand on the handle.",
      lead: "Ask Nell what she was doing at Vivian's door.",
    },
    "nell-props": {
      id: "nell-props",
      title: "The props checklist",
      kind: "record",
      text: "The Act Two props checklist: forty-two items ticked and timed in Harker's handwriting from 8:57 to 9:09, each tick initialled by the fireman on duty, who stood at the props table throughout.",
      lead: "Ask Nell how long she stayed at Vivian's door.",
    },
    "pym-pastilles": {
      id: "pym-pastilles",
      title: "The tin in the coat pocket",
      kind: "object",
      text: "In the cloakroom, in the pocket of the house doctor's overcoat: a tin of almond pastilles.",
      lead: "Ask Dr. Pym what he keeps in his coat pocket.",
    },
    "pym-faint": {
      id: "pym-faint",
      title: "The incident book",
      kind: "record",
      text: "The dress-circle incident book: “8:50 lady fainted, row B. Dr. Pym attending. 9:10 lady recovered and returned to her seat. Doctor with her throughout.” Signed by the head usher.",
      lead: "Ask Dr. Pym who he was looking after at the interval.",
    },
    "rosie-deed": {
      id: "rosie-deed",
      title: "The deed of gift",
      kind: "record",
      text: "With Vivian's solicitor, signed in the spring: on her death the Orpheum Theatre and the land it stands on pass to her niece, Rosalind Hale.",
      lead: "Ask Rosalind who owns the Orpheum now.",
    },
    "rosie-pages": {
      id: "rosie-pages",
      title: "The page-turner",
      kind: "witness",
      text: "The pianist: “We play straight through the interval, twenty minutes without a break. Miss Hale turned every page. If she had left the stool for one bar, the whole stalls would have heard me stop.”",
      lead: "Ask Rosalind what the pit plays during the interval.",
    },

    // ── Extra exhibits for large tables ─────────────────────────────────────
    "tea-cup": {
      id: "tea-cup",
      title: "The first cup",
      kind: "object",
      text: "Vivian's own cup from 8:48, unwashed on the tray: tea, honey and lemon, nothing else. The flask beside it reeks of almonds. Whatever went in, went in after the first cup was poured.",
      lead: "Ask Pearl when she last saw the flask.",
    },
    "bar-coffee": {
      id: "bar-coffee",
      title: "The cold coffee",
      kind: "object",
      text: "On the stairs up to the lighting box: a cup of black coffee from the circle bar, full to the brim and stone cold. Somebody ordered it and never drank a drop.",
      lead: "Ask the table: who ordered a coffee at the circle bar?",
    },
    "paint-tin": {
      id: "paint-tin",
      title: "The tin of Orchard Green",
      kind: "object",
      text: "The green was mixed tonight for the party arch: one tin, which never left the foot of the dressing-room stairs. Nothing on the audience's side of the curtain has been painted in years.",
      lead: "Ask the table: who has been near the dressing-room stairs tonight?",
    },
    "cordelia-letter": {
      id: "cordelia-letter",
      title: "Cordelia's letter",
      kind: "record",
      text: "A letter to Vivian from her sister Cordelia, seventeen years old: “I have lent my only copy of the play to a clever young director to read. He says it needs work. I do hope he gives it back.”",
      lead: "Ask the table: who was a clever young director seventeen years ago?",
    },
    "tabby-offer": {
      id: "tabby-offer",
      title: "A letter from the Lyric",
      kind: "record",
      text: "In the understudy's coat: a signed contract from the Lyric Theatre. Miss Quill opens there as leading lady next month, at three times her Orpheum wage.",
      lead: "Ask Tabitha where she will be working next month.",
    },
    "dorian-contract": {
      id: "dorian-contract",
      title: "The film contract",
      kind: "record",
      text: "A film contract signed tonight at the Crown and Anchor, witnessed by the landlord at 9:05. Mr Vane sails for California on Friday. He was leaving the Orpheum whatever happened.",
      lead: "Ask Dorian what he signed tonight.",
    },
  },

  // Every core card (the first fifteen above) is dealt at every player count.
  // Nobody holds a card whose main job is to clear themselves, and the culprit
  // holds no line of proof.
  deals: {
    5: {
      hugo: CULPRIT_HAND,
      tabby: ["cue-sheet", "crown-slip", "wet-rail"],
      dorian: ["syrup-bottle", "gown-hem", "pass-door"],
      pearl: ["box-calls", "curtain-jam", "manuscript"],
      felix: ["bar-gap", "tabby-phone", "paint-script"],
    },
    6: {
      hugo: CULPRIT_HAND,
      tabby: ["cue-sheet", "crown-slip", "gideon-seat"],
      dorian: ["syrup-bottle", "gown-hem", "gideon-notebook"],
      pearl: ["box-calls", "curtain-jam", "critic-note"],
      felix: ["bar-gap", "tabby-phone", "paint-script"],
      gideon: ["wet-rail", "manuscript", "pass-door"],
    },
    7: {
      hugo: CULPRIT_HAND,
      tabby: ["cue-sheet", "crown-slip", "gideon-seat"],
      dorian: ["syrup-bottle", "gown-hem", "gideon-notebook"],
      pearl: ["box-calls", "curtain-jam", "critic-note"],
      felix: ["bar-gap", "tabby-phone", "sol-bridge"],
      gideon: ["wet-rail", "manuscript", "sol-overalls"],
      sol: ["paint-script", "pass-door", "box-silhouette"],
    },
    8: DEAL_8,
    ...largeTableDeals(),
  },

  narration: {
    lobby: [
      "Welcome to the Orpheum Theatre, on its very last night.",
      "Before the final curtain, one of you will do something unforgivable, and the rest of you must work out who.",
      "Everyone needs their own phone. When the whole company has arrived, the host will start the game.",
    ],
    briefing: [
      "Tonight is the last performance of The Glass Orchard, and the last night of the Orpheum itself.",
      "Dame Vivian Lark, its owner and its star, had one rule. No almonds, ever. A single spoonful could stop her heart.",
      "At the interval she drank a cup of her honey tea, and was perfectly well. Twenty minutes later she drank another. She never finished Act Two.",
      "Someone put almond in that flask during the interval, between ten to nine and ten past. One of you did it.",
      "Now, quietly. Read the case on your screen. Then open your secret card. Keep it to yourself.",
      "When you know who you are, and what you are hiding, tap Ready.",
    ],
    interviews: [
      "Phones down. Eyes up.",
      "Go around the table. Introduce yourself in character, and say where you were during the interval.",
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
      "Who spiked the tea? Vote in secret. You cannot vote for yourself, and your vote locks the moment you cast it.",
    ],
    runoff: ["The table is split. It is a tie.", "Vote again, between the tied suspects only. Another tie, and the culprit walks free."],
    revealCaught: ["The table has spoken. And the table was right.", "{culprit}, played by {player}, spiked the tea."],
    revealEscaped: [
      "The table has spoken. And the table was wrong.",
      "The real culprit was {culprit}, played by {player}, who takes a final bow and walks out of the Orpheum a free soul.",
    ],
  },

  culpritBrief: {
    truth:
      "You did it. You did not write “The Glass Orchard”: Vivian's late sister Cordelia did, and you kept her only copy. This week Vivian found another in a trunk and meant to tell the Courier's critic after the curtain. At the interval you finished your notes in the lighting box at 8:52, ordered a coffee at the circle bar, took the almond syrup while the barman fetched milk, let yourself through the pass door with your key, climbed the dressing-room stairs and poured it into her flask. You were back in the box by 9:09.",
    dangers:
      "What can sink you: the lighting operator knows you left at 8:52; the prompt desk rang the box for you twice; you wrapped the syrup bottle in a page torn from tonight's notes; you put your hand on a freshly painted stair rail and there is green paint on your script; the pass door was left unlocked; and Cordelia's manuscript is still in Vivian's trunk. You don't know who holds which.",
    advice:
      "Your statement is on the record, so stand by it. Give the table a better story: an understudy with a gown ready, a leading man who wrote a threat, a dresser who made the tea and is in the will. Only what reaches the Evidence Board is proven.",
  },

  solution: {
    culpritId: "hugo",
    headline: "Hugo Marchetti spiked the tea.",
    motive:
      "Hugo Marchetti never wrote “The Glass Orchard”. Vivian's sister Cordelia did. She lent him her only copy, and when she died he staged it as his own. This week Vivian found a second manuscript in an old trunk, and she meant to tell the critic of the Courier as soon as the curtain fell.",
    method:
      "Hugo finished his notes in the lighting box at 8:52. At the circle bar he ordered a coffee he did not want, and while the barman fetched milk he took the almond syrup. He let himself through the pass door with the director's key, climbed the dressing-room stairs, and poured the syrup into the flask on Vivian's table.",
    timeline: [
      { time: "8:40", text: "Sol paints the dressing-room stair rail green for the closing party." },
      { time: "8:48", text: "Act One ends. Vivian drinks her first cup, which is harmless. Her hem is torn; Pearl takes the gown to wardrobe." },
      { time: "8:50", text: "The interval begins. Vivian goes to the green room. Felix locks the pass door, then the curtain jams and he runs the scene change in front of the stalls. Dorian slips out to the Crown." },
      { time: "8:52", text: "Hugo finishes his notes and leaves the lighting box. The operator has it to himself." },
      { time: "8:54", text: "At the circle bar Hugo orders a coffee. The barman goes for milk. Hugo takes the almond syrup, wrapped in the top page of his notes." },
      { time: "8:55", text: "Nell knocks at Vivian's door with flowers, gets no answer and leaves them outside." },
      { time: "8:58", text: "The prompt desk rings the lighting box for the director. He is not there. Hugo unlocks the pass door and goes backstage." },
      { time: "9:00", text: "Hugo climbs the dressing-room stairs, gripping the wet rail, and pours the syrup into the flask." },
      { time: "9:03", text: "The prompt desk rings the box again. Still not there. Hugo buries the bottle in the fire bucket." },
      { time: "9:09", text: "Hugo is back in the lighting box, with a green thumbprint on his script and a cold coffee left on the stairs." },
      { time: "9:10", text: "Vivian returns and drinks her second cup. The pass door is found unlocked." },
    ],
    proof: [
      {
        title: "The empty lighting box",
        cardIds: ["cue-sheet", "box-calls", "box-silhouette"],
        text: "Hugo said he spent the interval in the lighting box. The operator had the box to himself from 8:52, and the prompt desk rang for the director twice and was told he was not there.",
      },
      {
        title: "The almond syrup",
        cardIds: ["syrup-bottle", "bar-gap", "notes-unissued", "bar-coffee"],
        text: "The syrup came from the circle bar, taken at 8:54 while the barman fetched milk for a coffee nobody drank. The bottle was wrapped in the top page of tonight's notes, in green ink, which had not been handed to anyone.",
      },
      {
        title: "The green paint",
        cardIds: ["wet-rail", "paint-script", "paint-tin"],
        text: "Someone gripped the wet rail of the dressing-room stairs during the interval. The only green paint in the building was backstage, and there is a fresh green thumbprint on the director's script in the lighting box.",
      },
      {
        title: "The pass door",
        cardIds: ["pass-door"],
        text: "Whoever took the syrup had to get from the bar to the dressing rooms. The pass door was locked at 8:50 and unlocked by 9:10. Felix's key was on stage with him, the front-of-house key was sealed in the safe, and the third key is the director's.",
      },
      {
        title: "The real author",
        cardIds: ["manuscript", "critic-note", "cordelia-letter"],
        text: "Cordelia Lark wrote “The Glass Orchard” two years before Hugo staged it as his own. Vivian had the proof in her trunk and was going to hand the story to the Courier tonight.",
      },
    ],
    cleared: [
      {
        characterId: "tabby",
        cardIds: ["tabby-phone", "tabby-offer"],
        text: "The second gown was wardrobe's joke: an understudy's costume is always kept ready. Tabitha spent the whole interval on the telephone to her mother, with the operator listening, and she had already signed for a better part elsewhere.",
      },
      {
        characterId: "dorian",
        cardIds: ["crown-slip", "dorian-contract"],
        text: "Dorian's note meant he would walk out, and he was about to. He spent the interval across the lane at the Crown and Anchor, signing a film contract.",
      },
      {
        characterId: "pearl",
        cardIds: ["gown-hem", "tea-cup"],
        text: "Pearl made the tea and is in the will. But the first cup from her flask was harmless, and she spent the interval putting four feet of hand stitching into a torn hem.",
      },
      {
        characterId: "felix",
        cardIds: ["curtain-jam"],
        text: "Felix holds the keys and loses his job tonight. But three hundred people watched him run the scene change under a jammed curtain.",
      },
      {
        characterId: "gideon",
        cardIds: ["gideon-seat"],
        text: "What Vivian “deserved”, in Gideon's notebook, was the best review of her life. The feud was a twenty-year joke between friends, and he never left his seat.",
      },
      {
        characterId: "sol",
        cardIds: ["sol-bridge"],
        text: "Sol was green to the elbows, but he was forty feet up a ladder painting the moon, and the flyman never let go of it.",
      },
      {
        characterId: "winnie",
        cardIds: ["winnie-till"],
        text: "The forty pounds went to an usher with a sick child. Winnie sold sixty-one ices in twenty minutes and never left the kiosk.",
      },
      {
        characterId: "tull",
        cardIds: ["tull-book"],
        text: "Barnaby wrote an angry letter about his pension and regretted it. He signed for a delivery every three minutes of the interval.",
      },
      {
        characterId: "celeste",
        cardIds: ["celeste-queue"],
        text: "The telegram was how two old rivals said hello. Celeste is in all eleven of the photographer's plates from the foyer.",
      },
      {
        characterId: "pryce",
        cardIds: ["pryce-box"],
        text: "Monty's policy was ordinary theatre insurance, and badly needed. He sat beside the Mayor for the whole interval.",
      },
      {
        characterId: "nell",
        cardIds: ["nell-props"],
        text: "Nell knocked, got no answer and left the flowers outside. From 8:57 the fireman initialled every tick on her props list.",
      },
      {
        characterId: "pym",
        cardIds: ["pym-faint"],
        text: "The pastilles were the doctor's own bad habit and the tin was full. He was kneeling beside a fainting lady in the dress circle from bell to bell.",
      },
      {
        characterId: "rosie",
        cardIds: ["rosie-pages"],
        text: "Rosalind inherits the Orpheum, and wanted it kept open. But she turned every page of twenty minutes of music in full view of the stalls.",
      },
    ],
    epilogue:
      "The review the Courier printed in the morning was not about the play. It was about a manuscript in a trunk, a green thumbprint, and a playwright named Cordelia Lark, who finally got her name on the poster.",
  },
};
