// Card detail: large image URL, API sources and one view model for both APIs.
// Pure and browser-safe (no DOM), so it runs in node:test too.

export interface CardDetail {
  name: string;
  tags: string[]; // category, stage/subtypes, trainer type
  hp: string;
  types: string[];
  abilities: { kind: string; name: string; text: string }[];
  attacks: { cost: string[]; name: string; damage: string; text: string }[];
  weakness: string;
  resistance: string;
  retreat: string;
  text: string[]; // trainer/energy effect or rules
  flavor: string;
  rarity: string;
  illustrator: string;
  set: string;
  regulation: string;
}

// API payloads are untyped JSON; any field may be missing.
type Json = Record<string, any>;

const POKEMONTCG = "https://images.pokemontcg.io/";

export function hiresUrl(img: string): string {
  if (img.startsWith(POKEMONTCG)) return img.replace(/\.png$/, "_hires.png");
  return img.replace(/\/low\.webp$/, "/high.webp");
}

// TCGdex (Spanish first) knows every catalog card, including the ones whose images
// come from pokemontcg.io; the pokemontcg API is only the English last resort for those.
export function detailSources(card: { id: string; img: string }): string[] {
  const id = encodeURIComponent(card.id);
  const urls = ["es", "en"].map((lang) => `https://api.tcgdex.net/v2/${lang}/cards/${id}`);
  if (card.img.startsWith(POKEMONTCG)) urls.push(`https://api.pokemontcg.io/v2/cards/${id}`);
  return urls;
}

const str = (v: unknown) => (v == null ? "" : String(v));
const list = (v: unknown): Json[] => (Array.isArray(v) ? v : []);
const typeValues = (v: unknown) => list(v).map((x) => `${str(x.type)} ${str(x.value)}`.trim()).join(", ");

export function fromTcgdex(c: Json): CardDetail {
  return {
    name: str(c.name),
    tags: [c.category, c.stage, c.trainerType, c.energyType].filter(Boolean).map(String),
    hp: str(c.hp),
    types: list(c.types).map(String),
    abilities: list(c.abilities).map((a) => ({ kind: str(a.type), name: str(a.name), text: str(a.effect) })),
    attacks: list(c.attacks).map((a) => ({
      cost: list(a.cost).map(String),
      name: str(a.name),
      damage: str(a.damage),
      text: str(a.effect),
    })),
    weakness: typeValues(c.weaknesses),
    resistance: typeValues(c.resistances),
    retreat: str(c.retreat),
    text: c.effect ? [str(c.effect)] : [],
    flavor: str(c.description),
    rarity: str(c.rarity),
    illustrator: str(c.illustrator),
    set: str(c.set?.name),
    regulation: str(c.regulationMark),
  };
}

export function fromPokemonTcg(payload: Json): CardDetail {
  const c: Json = payload.data ?? payload;
  return {
    name: str(c.name),
    tags: [c.supertype, ...list(c.subtypes)].filter(Boolean).map(String),
    hp: str(c.hp),
    types: list(c.types).map(String),
    abilities: list(c.abilities).map((a) => ({ kind: str(a.type), name: str(a.name), text: str(a.text) })),
    attacks: list(c.attacks).map((a) => ({
      cost: list(a.cost).map(String),
      name: str(a.name),
      damage: str(a.damage),
      text: str(a.text),
    })),
    weakness: typeValues(c.weaknesses),
    resistance: typeValues(c.resistances),
    retreat: Array.isArray(c.retreatCost) ? String(c.retreatCost.length) : "",
    text: list(c.rules).map(String),
    flavor: str(c.flavorText),
    rarity: str(c.rarity),
    illustrator: str(c.artist),
    set: str(c.set?.name),
    regulation: str(c.regulationMark),
  };
}

// Picks the normalizer for a source URL returned by detailSources.
export function normalize(url: string, payload: Json): CardDetail {
  return url.includes("api.pokemontcg.io") ? fromPokemonTcg(payload) : fromTcgdex(payload);
}
