import {
  SEARCH_TYPES,
  type DocumentType,
  type IsoDate,
  type OrderDocument,
  type OrderStatus,
  type OrdersDataset,
  type OrderWithDocuments,
  type Researcher,
} from '../src/app/orders/order.model.ts';

const SEED = 20261222;
const REFERENCE_DATE: IsoDate = '2026-12-22';
const ORDER_COUNT = 2000;
const FIRST_ORDER_NUMBER = 2201;
const CREATION_PERIOD_DAYS = 180;
const MS_PER_DAY = 86_400_000;
const MIN_DOCUMENT_AGE_DAYS = 30;

/** Signed by or filed against the current owner, so they cannot predate the deed. */
const OWNER_DOCUMENTS: ReadonlySet<DocumentType> = new Set<DocumentType>([
  'Mortgage',
  'Assignment of Rents',
  "Mechanic's Lien",
]);

const RESEARCHERS: Researcher[] = [
  { id: 'r-kowalski', name: 'D. Kowalski' },
  { id: 'r-patel', name: 'R. Patel' },
  { id: 'r-chen', name: 'S. Chen' },
  { id: 'r-morales', name: 'T. Morales' },
];

// Counties are real places. Streets, people and companies are invented.
// In a parcel format, each # becomes a digit.
const COUNTIES = [
  { county: 'Cook', state: 'IL', city: 'Chicago', zip: '60647', parcel: '##-##-###-###-0000' },
  { county: 'Franklin', state: 'OH', city: 'Columbus', zip: '43215', parcel: '010-######-00' },
  { county: 'Wake', state: 'NC', city: 'Raleigh', zip: '27601', parcel: '17########' },
  { county: 'Mecklenburg', state: 'NC', city: 'Charlotte', zip: '28202', parcel: '###-###-##' },
  { county: 'Maricopa', state: 'AZ', city: 'Phoenix', zip: '85004', parcel: '###-##-###' },
  { county: 'Pima', state: 'AZ', city: 'Tucson', zip: '85701', parcel: '###-##-####' },
  { county: 'King', state: 'WA', city: 'Seattle', zip: '98104', parcel: '######-####' },
  { county: 'Travis', state: 'TX', city: 'Austin', zip: '78701', parcel: '##-####-####' },
  { county: 'Bexar', state: 'TX', city: 'San Antonio', zip: '78205', parcel: '#####-###-####' },
  {
    county: 'Pinellas',
    state: 'FL',
    city: 'Clearwater',
    zip: '33756',
    parcel: '##-##-##-#####-###',
  },
  { county: 'Orange', state: 'FL', city: 'Orlando', zip: '32801', parcel: '##-##-##-####-##-###' },
  { county: 'Orange', state: 'CA', city: 'Santa Ana', zip: '92701', parcel: '###-###-##' },
] as const;

const STREETS = [
  'Alderbrook Ln',
  'Copper Finch Rd',
  'Dunmarrow Ave',
  'Fernhollow St',
  'Gable Creek Dr',
  'Juniper Vale Ct',
  'Larkmoor Blvd',
  'Old Tannery Rd',
  'Quillfeather Way',
  'Saltbrush Ave',
  'Tamsin Hill Rd',
  'Windlass St',
] as const;
const INITIALS = 'ABCDEGHJKLMNPRSTW'.split('');
const SURNAMES = [
  'Abernall',
  'Brightwater',
  'Castellane',
  'Dovrance',
  'Eskerdale',
  'Fenwarrow',
  'Garravine',
  'Holloran',
  'Istrand',
  'Marchetta',
  'Ostrovane',
  'Pellworth',
  'Quintrell',
  'Sorrelby',
  'Tavarez',
  'Whitlowe',
] as const;
const COMPANIES = [
  'Brackenfold Holdings LLC',
  'Dovrance Property Group LLC',
  'Eskerdale Land Partners LP',
  'Garravine Homes Inc',
  'Ostrovane Realty Trust',
  'Tamsin Hill Ventures LLC',
] as const;
const LENDERS = [
  'Brackenfold Savings Bank',
  'Fenwarrow Mutual Lending',
  'Quillfeather Credit Union',
  'Windlass Home Loans',
] as const;
const CONTRACTORS = [
  'Dunmarrow Roofing & Masonry',
  'Istrand Plumbing Co',
  'Saltbrush Electric',
] as const;
const NOTES = [
  'Client asked for a call before any change to the due date.',
  'Confirm the legal description against the plat map.',
  'County index is incomplete before 1995. Check the paper books.',
  'Owner name appears with two spellings in the grantor index.',
  'Verify lien release with the county recorder before clearing title.',
] as const;

/** Small seeded generator (mulberry32), so the same seed always writes the same file. */
function createRandom(seed: number) {
  let state = seed;
  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const integer = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  return {
    integer,
    chance: (probability: number): boolean => next() < probability,
    pick: <T>(items: readonly T[]): T => {
      const item = items[integer(0, items.length - 1)];
      if (item === undefined) throw new Error('Cannot pick from an empty list');
      return item;
    },
  };
}
type Random = ReturnType<typeof createRandom>;

function shift(date: IsoDate, days: number): IsoDate {
  return new Date(Date.parse(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Moves Saturdays and Sundays back to Friday. */
function toWeekday(date: IsoDate): IsoDate {
  const day = new Date(date).getUTCDay();
  return shift(date, day === 6 ? -1 : day === 0 ? -2 : 0);
}

function person(random: Random): string {
  return `${random.pick(INITIALS)}. ${random.pick(SURNAMES)}`;
}

/** Nobody sells a property to themselves. Without a new draw, the other orders do not change. */
function seller(random: Random, buyer: string): string {
  const name = person(random);
  return name === buyer ? COMPANIES[0] : name;
}

function owner(random: Random): string {
  return random.chance(0.3) ? random.pick(COMPANIES) : person(random);
}

function pickStatus(random: Random, dueDate: IsoDate): OrderStatus {
  if (dueDate < REFERENCE_DATE) {
    const recent = dueDate >= shift(REFERENCE_DATE, -14);
    return random.chance(recent ? 0.25 : 0.005)
      ? random.pick(['Pending', 'In progress', 'In progress', 'Under review'] as const)
      : 'Completed';
  }
  return random.pick([
    'Pending',
    'Pending',
    'In progress',
    'In progress',
    'In progress',
    'Under review',
    'Completed',
  ] as const);
}

function documentDetails(
  random: Random,
  type: DocumentType,
  vestedOwner: string,
  county: string,
): { parties: string; pages: number } {
  switch (type) {
    case 'Warranty Deed':
      return {
        parties: `${seller(random, vestedOwner)} → ${vestedOwner}`,
        pages: random.integer(2, 6),
      };
    case 'Mortgage':
      return { parties: `${vestedOwner} → ${random.pick(LENDERS)}`, pages: random.integer(12, 28) };
    case 'Assignment of Rents':
      return { parties: `${vestedOwner} → ${random.pick(LENDERS)}`, pages: random.integer(4, 9) };
    case "Mechanic's Lien":
      return {
        parties: `${random.pick(CONTRACTORS)} → ${vestedOwner}`,
        pages: random.integer(2, 4),
      };
    case 'Tax Assessment':
      return { parties: `${county} County Treasurer`, pages: random.integer(1, 3) };
    case 'Plat Map':
      return {
        parties: `Subdivision Block ${String(random.integer(1, 40))}, Lot ${String(random.integer(1, 60))}`,
        pages: 1,
      };
  }
}

function createDocuments(
  random: Random,
  order: Pick<OrderWithDocuments, 'id' | 'status' | 'createdDate' | 'vestedOwner' | 'county'>,
): OrderDocument[] {
  if (order.status === 'Pending') return [];

  const types: DocumentType[] = ['Warranty Deed'];
  if (random.chance(0.7)) types.push('Mortgage');
  if (random.chance(0.2)) types.push('Assignment of Rents');
  if (random.chance(0.15)) types.push("Mechanic's Lien");
  if (random.chance(0.6)) types.push('Tax Assessment');
  if (random.chance(0.4)) types.push('Plat Map');

  const deedAge = random.integer(MIN_DOCUMENT_AGE_DAYS, 9000);
  return types.map((type, index) => {
    const daysAgo =
      type === 'Warranty Deed'
        ? deedAge
        : random.integer(MIN_DOCUMENT_AGE_DAYS, OWNER_DOCUMENTS.has(type) ? deedAge : 9000);
    const recordedDate = toWeekday(shift(order.createdDate, -daysAgo));
    return {
      id: `${order.id}-D${String(index + 1)}`,
      type,
      instrumentNumber: `${recordedDate.slice(0, 4)}-${String(random.integer(1, 299_999)).padStart(6, '0')}`,
      recordedDate,
      ...documentDetails(random, type, order.vestedOwner, order.county),
      // A completed order has no open questions left.
      needsReview: type === "Mechanic's Lien" && order.status !== 'Completed',
    };
  });
}

export function createDataset(): OrdersDataset {
  const random = createRandom(SEED);

  const createdDates = Array.from({ length: ORDER_COUNT }, () =>
    toWeekday(shift(REFERENCE_DATE, -random.integer(1, CREATION_PERIOD_DAYS))),
  ).sort();

  const orders = createdDates.map((createdDate, index): OrderWithDocuments => {
    const place = random.pick(COUNTIES);
    const id = `PW-${createdDate.slice(0, 4)}-${String(FIRST_ORDER_NUMBER + index).padStart(5, '0')}`;
    const dueDate = toWeekday(shift(createdDate, random.integer(7, 42)));
    const status = pickStatus(random, dueDate);
    const vestedOwner = owner(random);
    const base = {
      id,
      county: place.county,
      state: place.state,
      searchType: random.pick(SEARCH_TYPES),
      researcherId: status === 'Pending' && random.chance(0.6) ? null : random.pick(RESEARCHERS).id,
      createdDate,
      dueDate,
      status,
      parcelId: place.parcel.replaceAll('#', () => String(random.integer(0, 9))),
      propertyAddress: `${String(random.integer(100, 9899))} ${random.pick(STREETS)}, ${place.city}, ${place.state} ${place.zip}`,
      vestedOwner,
      notes: random.chance(0.25) ? random.pick(NOTES) : '',
    };
    return { ...base, documents: createDocuments(random, base) };
  });

  return { referenceDate: REFERENCE_DATE, researchers: RESEARCHERS, orders };
}

/** One order per line: a change in one order is a one-line diff. */
export function serializeDataset({ referenceDate, researchers, orders }: OrdersDataset): string {
  return [
    '{',
    `"referenceDate": ${JSON.stringify(referenceDate)},`,
    `"researchers": ${JSON.stringify(researchers)},`,
    '"orders": [',
    orders.map((order) => JSON.stringify(order)).join(',\n'),
    ']',
    '}',
    '',
  ].join('\n');
}
