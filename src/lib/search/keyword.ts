// Keyword matching for the public search (C66). Pure and import-free, so the unit
// tests load it. Georgian, English and Russian words are compared in one Latin
// spelling, so დიდველზე, "didveli" and "Дидвели" meet.

export interface KeywordDoc {
  kind: "property" | "service" | "post";
  /** What names the thing: its title (and a job's position). */
  title: string;
  location?: string | null;
  /** Everything else a plain word may be found in. */
  body?: string | null;
  /** property_type of a property, category of a service. */
  type?: string | null;
  forSale?: boolean | null;
  capacity?: number | null;
  amenities?: readonly string[];
}

type Kind =
  | "word"
  | "type"
  | "category"
  | "area"
  | "sale"
  | "rent"
  | "amenity"
  | "guests";

interface Term {
  kind: Kind;
  /** Folded stems; any of them as the start of a word is a hit. */
  keys: string[];
  /** Property types, service categories or amenity keys the word names. */
  values: readonly string[];
  guests: number;
}

// A closest match may miss a plain word, never one of these.
const STRICT: ReadonlySet<Kind> = new Set([
  "category",
  "sale",
  "rent",
  "guests",
]);

const TO_LATIN: Record<string, string> = Object.fromEntries(
  (
    "ა:a ბ:b გ:g დ:d ე:e ვ:v ზ:z თ:t ი:i კ:k ლ:l მ:m ნ:n ო:o პ:p ჟ:zh რ:r " +
    "ს:s ტ:t უ:u ფ:p ქ:k ღ:gh ყ:k შ:sh ჩ:ch ც:ts ძ:dz წ:ts ჭ:ch ხ:kh ჯ:j ჰ:h " +
    "а:a б:b в:v г:g д:d е:e ж:zh з:z и:i й:i к:k л:l м:m н:n о:o п:p р:r с:s " +
    "т:t у:u ф:p х:kh ц:ts ч:ch ш:sh щ:sh ъ: ы:i ь: э:e ю:iu я:ia"
  )
    .split(" ")
    .map((pair) => pair.split(":")),
);

/** One spelling for the three scripts and the usual Latin variants. */
function fold(word: string): string {
  const latin = Array.from(word, (c) => TO_LATIN[c] ?? c)
    .join("")
    .replace(/ph|f/g, "p")
    .replace(/q/g, "k")
    .replace(/y/g, "i")
    .replace(/x/g, "kh")
    .replace(/w/g, "ts")
    .replace(/c(?!h)/g, "k");
  // "kristall" = "kristal", but a short word keeps its doubles: "inn" is not
  // "in", and "zzzz" is not every word on z.
  const single = latin.replace(/([a-z])\1+/g, "$1");
  return single.length >= 4 ? single : latin;
}

// NFKC turns the "bold" Unicode letters some listings use into plain ones, and
// lowercasing turns Georgian capitals (Mtavruli) into the usual letters.
function words(text: string): string[] {
  return text
    .replace(/№/g, " ") // NFKC would glue "№313" into "No313"
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/(\d)(?=[ა-ჿа-я]|[a-z]{3})/g, "$1 ")
    .replace(/([a-z])(?=[ა-ჿ])/g, "$1 ") // "Skiბაკურიანი"
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const GEORGIAN_ENDINGS = (
  "ისთვის ებიდან ებთან ებში ებზე ებით ების ებს ები იდან სთან დან თან ში ზე " +
  "ის ით ად მდე ს"
).split(" ");
const RUSSIAN_ENDINGS = (
  "иями ями ами ого его ому ему ыми ими ах ях ов ев ей ой ый ий ая яя ое ее " +
  "ую юю ом ем ам ям ы и а я у ю е о ь й"
).split(" ");

function cut(word: string, endings: readonly string[], keep = 3): string {
  const ending = endings.find(
    (e) => word.endsWith(e) && word.length - e.length >= keep,
  );
  return ending ? word.slice(0, -ending.length) : word;
}

function stem(word: string): string {
  if (/[ა-ჿ]/.test(word)) {
    return cut(cut(word, GEORGIAN_ENDINGS), ["ა", "ი"]);
  }
  if (/[а-я]/.test(word)) return cut(word, RUSSIAN_ENDINGS);
  if (/\d/.test(word)) return word;
  // English plurals, and Georgian typed in Latin letters (didvelze, didveli).
  return cut(cut(cut(word, ["shi", "tan", "dan", "ze"], 4), ["s"]), ["i", "a"]);
}

const key = (word: string) => fold(stem(word));
const keySet = (list: string) => new Set(list.split(" ").map(key));

// Words that name something a listing stores, not just text it contains.
const CONCEPTS: [Kind, string, string?][] = [
  [
    "type",
    "ბინა აპარტამენტი apartment flat bina квартира апартаменты",
    "apartment flat",
  ],
  ["type", "კოტეჯი cottage kotej коттедж котедж", "cottage"],
  ["type", "ვილა villa вилла", "villa"],
  ["type", "სახლი house дом", "house"],
  ["type", "სასტუმრო hotel отель гостиница", "hotel"],
  ["type", "სტუდიო studio студия", "studio"],
  ["type", "მიწა ნაკვეთი land участок земля", "land"],
  ["category", "რესტორანი კაფე კვება restaurant cafe food ресторан кафе еда", "food"],
  [
    "category",
    "ტრანსპორტი ტაქსი ტრანსფერი მძღოლი transport taxi transfer driver транспорт такси трансфер водитель",
    "transport",
  ],
  [
    "category",
    "გართობა გასართობი entertainment развлечения развлечений",
    "entertainment",
  ],
  [
    "category",
    "ვაკანსია დასაქმება სამსახური job vacancy vacancies work вакансия работа",
    "employment",
  ],
  [
    "category",
    "დასუფთავება დამლაგებელი cleaning cleaner уборка клининг",
    "cleaning",
  ],
  ["category", "ხელოსანი ხელოსნები handyman мастер", "handyman"],
  ["area", "დიდველი კრისტალი didveli kristali crystal дидвели кристалл"],
  ["area", "ცენტრი პარკი centri center centre park центр парк"],
  ["area", "კოხტა მიტარბი kokhta mitarbi кохта митарби"],
  ["sale", "იყიდება გასაყიდი გაყიდვა sale buy продажа продается купить"],
  [
    "rent",
    "ქირავდება ქირა ქირაობა გასაქირავებელი rent rental аренда сдается снять посуточно",
  ],
  ["amenity", "ბუხარი ბუხრით ბუხრიანი fireplace камин", "fireplace"],
  ["amenity", "პარკინგი parking парковка", "parking"],
  ["amenity", "wifi ინტერნეტი internet вайфай интернет", "wifi"],
  [
    "amenity",
    "აივანი აივნით balcony балкон",
    "standard_balcony french_balcony large_terrace",
  ],
  ["amenity", "ტერასა terrace терраса", "large_terrace"],
  ["amenity", "ეზო ეზოთი yard двор", "yard"],
];

const BY_KEY = new Map<string, Term>();
for (const [kind, list, values] of CONCEPTS) {
  const keys = [...keySet(list)];
  const term = { kind, keys, values: values?.split(" ") ?? [], guests: 0 };
  for (const k of keys) BY_KEY.set(k, term);
}

const PEOPLE = keySet(
  "კაცი კაციანი ადამიანი სტუმარი სტუმრის სტუმრიანი პერსონა guest people " +
    "person pax человек человека гостей гостя гость чел",
);
// Filler, and the resort's own name: every listing is in Bakuriani.
const IGNORED = keySet(
  "და ან თუ ში ზე თან დან ახლოს მახლობლად გვერდით for in at on near the a an " +
    "with and or of to и в во на у с со для рядом около возле ბაკურიანი " +
    "bakuriani бакуриани",
);

// More words than anyone types. The search page matches on the server, so the
// work per query must not grow with the length of the URL.
const MAX_TERMS = 10;

function parseQuery(query: string): Term[] {
  const tokens = words(query);
  const terms: Term[] = [];
  const filler: Term[] = [];
  // A word said twice, or two words for one stored value, is searched once.
  const seen = new Set<string>();
  const add = (list: Term[], id: string, term: Term) => {
    if (seen.has(id)) return;
    seen.add(id);
    list.push(term);
  };
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const isNumber = /^\d+$/.test(token);
    // "4 კაცზე", "4 guests", "на 4 человек": a head count, not two words.
    if (isNumber && tokens[i + 1] && PEOPLE.has(key(tokens[i + 1]))) {
      const guests = Number(token);
      add(terms, `guests ${guests}`, {
        kind: "guests",
        keys: [],
        values: [],
        guests,
      });
      i += 1;
      continue;
    }
    const k = key(token);
    if (!k) continue;
    const term = BY_KEY.get(k) ?? {
      kind: "word" as const,
      keys: [k],
      values: [],
      guests: 0,
    };
    const skip = IGNORED.has(k) || (!isNumber && token.length === 1);
    add(skip ? filler : terms, `${term.kind} ${term.keys.join(" ")}`, term);
  }
  // Nothing but filler ("ბაკურიანი"): search for it after all.
  return (terms.length ? terms : filler).slice(0, MAX_TERMS);
}

interface Word {
  raw: string;
  folded: string;
  /** Its stems without the ending, filled in on first use. */
  stems?: [string, string];
}

// Worked out once per word, not once per query word.
function stemsOf(word: Word): [string, string] {
  return (word.stems ??= [key(word.raw), key(word.raw.replace(/ing$/, ""))]);
}

interface Folded {
  title: Word[];
  location: Word[];
  body: Word[];
}

// A longer stem may start a word. A number must be the whole word ("2" is not
// "25"), and so must a stem of three letters or fewer, with or without its
// ending: "tv" is not «თვე» (month), «спа» is not «спальня».
function has(list: Word[], keys: string[]): boolean {
  return list.some((word) =>
    keys.some((k) => {
      if (/^\d+$/.test(k)) return word.folded === k;
      if (k.length > 3) return word.folded.startsWith(k);
      return word.folded === k || stemsOf(word).includes(k);
    }),
  );
}

/** 0 = no hit; otherwise where it hit: title 4, stored value 3, place 2, text 1. */
function score(term: Term, doc: KeywordDoc, text: Folded): number {
  const inTitle = has(text.title, term.keys) ? 4 : 0;
  const inBody = has(text.body, term.keys) ? 1 : 0;
  const stored = (value: string | null | undefined) =>
    value && term.values.includes(value) ? 3 : 0;
  const isProperty = doc.kind === "property";
  switch (term.kind) {
    case "guests":
      // A listing that never stated its capacity counts as one guest.
      return isProperty && (doc.capacity ?? 1) >= term.guests ? 2 : 0;
    case "sale":
      return isProperty ? (doc.forSale ? 3 : 0) : inTitle;
    case "rent":
      return isProperty ? (doc.forSale ? 0 : 3) : inTitle || inBody;
    case "category":
      // Never the description: a flat "near a restaurant" is not a restaurant.
      return inTitle || (doc.kind === "service" ? stored(doc.type) : 0);
    case "area":
      return inTitle || (has(text.location, term.keys) ? 3 : 0);
    case "type":
      if (!isProperty) return inTitle;
      return inTitle || stored(doc.type) || inBody;
    case "amenity":
      return inTitle || (doc.amenities?.some(stored) ? 3 : 0) || inBody;
    default:
      return inTitle || (has(text.location, term.keys) ? 2 : 0) || inBody;
  }
}

function scores(terms: Term[], doc: KeywordDoc): number[] {
  const read = (value: string | null | undefined): Word[] =>
    words(value ?? "").map((raw) => ({ raw, folded: fold(raw) }));
  const text = {
    title: read(doc.title),
    location: read(doc.location),
    body: read(doc.body),
  };
  return terms.map((term) => score(term, doc, text));
}

/** A test for the category pages' search boxes: every word must be found. */
export function keywordFilter(query: string): (doc: KeywordDoc) => boolean {
  const terms = parseQuery(query);
  if (!terms.length) return () => !query.trim();
  return (doc) => scores(terms, doc).every((s) => s > 0);
}

/**
 * The items holding every word, best first. When none does and there are two
 * words or more, the closest ones (at least half the words), flagged `partial`.
 * Ties keep the incoming order.
 */
export function rankByKeyword<T>(
  query: string,
  items: readonly T[],
  toDoc: (item: T) => KeywordDoc,
): { items: T[]; partial: boolean } {
  const terms = parseQuery(query);
  if (!terms.length) return { items: [], partial: false };
  const scored = items.map((item, index) => {
    const found = scores(terms, toDoc(item));
    return {
      item,
      index,
      matched: found.filter((s) => s > 0).length,
      total: found.reduce((sum, s) => sum + s, 0),
      strict: terms.every((t, i) => !STRICT.has(t.kind) || found[i] > 0),
    };
  });
  let kept = scored.filter((s) => s.matched === terms.length);
  const partial = !kept.length && terms.length > 1;
  if (partial) {
    const needed = Math.ceil(terms.length / 2);
    kept = scored.filter((s) => s.strict && s.matched >= needed);
  }
  kept.sort(
    (a, b) => b.matched - a.matched || b.total - a.total || a.index - b.index,
  );
  return {
    items: kept.map((s) => s.item),
    partial: partial && kept.length > 0,
  };
}
