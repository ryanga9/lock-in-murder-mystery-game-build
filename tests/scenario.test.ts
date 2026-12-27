import { test } from "node:test";
import assert from "node:assert/strict";
import { listScenarios } from "../src/game/scenarios";

// Structural guarantees every case must meet, at every supported player count.

for (const s of listScenarios()) {
  const culprit = s.solution.culpritId;
  const proofCards = new Set(s.solution.proof.flatMap((p) => p.cardIds));
  const coreIds = s.characters.slice(0, s.minPlayers).map((c) => c.id);
  const coreCards = new Set(Object.values(s.deals[s.minPlayers]).flat());

  test(`${s.id}: culprit is in the core cast`, () => {
    assert.ok(coreIds.includes(culprit));
  });

  for (let n = s.minPlayers; n <= s.maxPlayers; n++) {
    const deal = s.deals[n];
    const active = s.characters.slice(0, n).map((c) => c.id);
    const dealt = Object.values(deal).flat();

    test(`${s.id} @${n}: every active character holds three real, unique cards`, () => {
      assert.deepEqual(Object.keys(deal).sort(), active.slice().sort());
      for (const id of active) assert.equal(deal[id].length, 3);
      assert.equal(new Set(dealt).size, dealt.length, "a card is dealt twice");
      for (const id of dealt) assert.ok(s.cards[id], `unknown card ${id}`);
    });

    test(`${s.id} @${n}: every core card reaches an active player`, () => {
      for (const id of coreCards) assert.ok(dealt.includes(id), `${id} missing at ${n}`);
    });

    test(`${s.id} @${n}: the culprit never holds evidence against themselves`, () => {
      for (const id of deal[culprit]) assert.ok(!proofCards.has(id), id);
    });

    test(`${s.id} @${n}: at least three lines of proof survive any one burned envelope`, () => {
      // A line survives a burn if some card of it is held by another investigator.
      const holderOf = (card: string) => active.find((c) => deal[c].includes(card));
      for (const victim of active.filter((c) => c !== culprit)) {
        const surviving = s.solution.proof.filter((line) =>
          line.cardIds.some((card) => {
            const h = holderOf(card);
            return h && h !== victim && h !== culprit;
          }),
        );
        assert.ok(surviving.length >= 3, `burning ${victim} leaves ${surviving.length} lines`);
      }
    });

    test(`${s.id} @${n}: nobody holds a card whose title or text names them`, () => {
      for (const id of active) {
        // Match on surname, or first name when the surname is also the lodge's.
        const parts = s.characters.find((c) => c.id === id)!.name.split(" ");
        const token = s.title.includes(parts[parts.length - 1]) ? parts[0] : parts[parts.length - 1];
        for (const card of deal[id]) {
          assert.ok(!s.cards[card].text.includes(token), `${id} holds ${card}, which is about them`);
        }
      }
    });

    test(`${s.id} @${n}: every innocent is cleared by a card someone else holds`, () => {
      for (const id of active.filter((c) => c !== culprit)) {
        const entry = s.solution.cleared.find((c) => c.characterId === id);
        assert.ok(entry, `no clearing text for ${id}`);
        const outside = entry.cardIds.filter(
          (card) => dealt.includes(card) && !deal[id].includes(card),
        );
        assert.ok(outside.length >= 1, `${id} cannot be cleared at ${n}`);
      }
    });
  }
}
