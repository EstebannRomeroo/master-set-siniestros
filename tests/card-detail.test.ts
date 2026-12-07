import { test } from "node:test";
import assert from "node:assert/strict";
import { detailSources, fromPokemonTcg, fromTcgdex, hiresUrl } from "../src/lib/card-detail.ts";

test("hiresUrl swaps TCGdex low.webp for high.webp and pokemontcg X.png for X_hires.png", () => {
  assert.equal(
    hiresUrl("https://assets.tcgdex.net/en/sv/sv09/101/low.webp"),
    "https://assets.tcgdex.net/en/sv/sv09/101/high.webp",
  );
  assert.equal(
    hiresUrl("https://images.pokemontcg.io/swsh9tg/TG05.png"),
    "https://images.pokemontcg.io/swsh9tg/TG05_hires.png",
  );
  assert.equal(hiresUrl("/sleeves/x.jpg"), "/sleeves/x.jpg");
});

test("detailSources tries TCGdex es then en, and pokemontcg last for its images", () => {
  assert.deepEqual(detailSources({ id: "sv09-101", img: "https://assets.tcgdex.net/en/sv/sv09/101/low.webp" }), [
    "https://api.tcgdex.net/v2/es/cards/sv09-101",
    "https://api.tcgdex.net/v2/en/cards/sv09-101",
  ]);
  assert.deepEqual(detailSources({ id: "swsh9tg-TG05", img: "https://images.pokemontcg.io/swsh9tg/TG05.png" }), [
    "https://api.tcgdex.net/v2/es/cards/swsh9tg-TG05",
    "https://api.tcgdex.net/v2/en/cards/swsh9tg-TG05",
    "https://api.pokemontcg.io/v2/cards/swsh9tg-TG05",
  ]);
});

test("fromTcgdex maps a Pokémon card", () => {
  const d = fromTcgdex({
    category: "Pokémon",
    name: "Bombirdier",
    hp: 120,
    types: ["Oscura"],
    stage: "Básico",
    abilities: [{ type: "Habilidad", name: "Vuelo", effect: "Hace algo." }],
    attacks: [
      { cost: ["Incolora"], name: "Planeo", damage: 20 },
      { cost: ["Oscura"], name: "Dejada", effect: "Descarta." },
    ],
    weaknesses: [{ type: "Rayo", value: "×2" }],
    resistances: [{ type: "Lucha", value: "-30" }],
    retreat: 1,
    rarity: "Común",
    illustrator: "Gemi",
    set: { name: "Juntos de Aventuras" },
    regulationMark: "H",
    description: "Lanza bombas.",
  });
  assert.deepEqual(d, {
    name: "Bombirdier",
    tags: ["Pokémon", "Básico"],
    hp: "120",
    types: ["Oscura"],
    abilities: [{ kind: "Habilidad", name: "Vuelo", text: "Hace algo." }],
    attacks: [
      { cost: ["Incolora"], name: "Planeo", damage: "20", text: "" },
      { cost: ["Oscura"], name: "Dejada", damage: "", text: "Descarta." },
    ],
    weakness: "Rayo ×2",
    resistance: "Lucha -30",
    retreat: "1",
    text: [],
    flavor: "Lanza bombas.",
    rarity: "Común",
    illustrator: "Gemi",
    set: "Juntos de Aventuras",
    regulation: "H",
  });
});

test("fromTcgdex tolerates a trainer with missing fields", () => {
  const d = fromTcgdex({ category: "Entrenador", name: "Poción", trainerType: "Objeto", effect: "Cura 30." });
  assert.equal(d.name, "Poción");
  assert.deepEqual(d.tags, ["Entrenador", "Objeto"]);
  assert.deepEqual(d.text, ["Cura 30."]);
  assert.deepEqual(d.attacks, []);
  assert.equal(d.hp, "");
  assert.equal(d.weakness, "");
  assert.equal(d.retreat, "");
  assert.equal(d.set, "");
});

test("fromPokemonTcg unwraps data and maps the English payload", () => {
  const d = fromPokemonTcg({
    data: {
      name: "Umbreon VMAX",
      supertype: "Pokémon",
      subtypes: ["VMAX"],
      hp: "310",
      types: ["Darkness"],
      abilities: [{ name: "Dark Signal", text: "Switch.", type: "Ability" }],
      attacks: [{ name: "Max Darkness", cost: ["Darkness", "Colorless"], damage: "160", text: "" }],
      weaknesses: [{ type: "Grass", value: "×2" }],
      retreatCost: ["Colorless", "Colorless"],
      rules: ["VMAX rule: ..."],
      rarity: "Rare Holo VMAX",
      artist: "AKIRA EGAWA",
      flavorText: "Night.",
      set: { name: "Brilliant Stars Trainer Gallery" },
      regulationMark: "F",
    },
  });
  assert.deepEqual(d, {
    name: "Umbreon VMAX",
    tags: ["Pokémon", "VMAX"],
    hp: "310",
    types: ["Darkness"],
    abilities: [{ kind: "Ability", name: "Dark Signal", text: "Switch." }],
    attacks: [{ cost: ["Darkness", "Colorless"], name: "Max Darkness", damage: "160", text: "" }],
    weakness: "Grass ×2",
    resistance: "",
    retreat: "2",
    text: ["VMAX rule: ..."],
    flavor: "Night.",
    rarity: "Rare Holo VMAX",
    illustrator: "AKIRA EGAWA",
    set: "Brilliant Stars Trainer Gallery",
    regulation: "F",
  });
});
