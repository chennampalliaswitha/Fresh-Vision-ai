import { SampleProduceItem } from '../types';

export const PRODUCE_TYPES = [
  'Apple',
  'Banana',
  'Orange',
  'Tomato',
  'Potato',
  'Cucumber',
  'Bell Pepper',
  'Strawberry',
  'Mango',
  'Carrot',
] as const;

export const TWENTY_CLASS_TAXONOMY = PRODUCE_TYPES.flatMap((produce) => [
  {
    id: `fresh_${produce.toLowerCase().replace(/\s+/g, '_')}`,
    className: `Fresh ${produce}`,
    produceType: produce,
    freshness: 'Fresh' as const,
    trainCount: 840,
    valCount: 180,
    testCount: 180,
    keyVisualCue:
      produce === 'Apple'
        ? 'Glossy intact skin, crisp stem, uniform red/green pigmentation'
        : produce === 'Banana'
        ? 'Bright yellow firm peel, green-yellow crown, minimal speckling'
        : produce === 'Orange'
        ? 'Taut dimpled citrus rind, vibrant hue, dry calyx button'
        : produce === 'Tomato'
        ? 'Firm smooth taut pericarp, bright green intact calyx'
        : produce === 'Potato'
        ? 'Dry earthy periderm, shallow eyes, no greening or sprouts'
        : produce === 'Cucumber'
        ? 'Deep uniform green skin, firm turgid body, waxy sheen'
        : produce === 'Bell Pepper'
        ? 'Crisp glossy lobes, thick firm walls, vibrant green stem'
        : produce === 'Strawberry'
        ? 'Bright crimson achenes, crisp green sepals, zero exudate'
        : produce === 'Mango'
        ? 'Smooth plump cheeks, golden-red blush, intact dry stem'
        : 'Turgid vibrant orange taproot, smooth skin, crisp crown',
  },
  {
    id: `rotten_${produce.toLowerCase().replace(/\s+/g, '_')}`,
    className: `Rotten ${produce}`,
    produceType: produce,
    freshness: 'Rotten' as const,
    trainCount: 820,
    valCount: 175,
    testCount: 175,
    keyVisualCue:
      produce === 'Apple'
        ? 'Brown necrotic bruising, wrinkled skin, white/gray mold spores'
        : produce === 'Banana'
        ? 'Blackened stem, confluent dark mottled peel, collapsed soft flesh'
        : produce === 'Orange'
        ? 'Green/white Penicillium mold mats, sunken water-soaked rind'
        : produce === 'Tomato'
        ? 'Collapsed epidermis, wet leakage, black alternaria lesions'
        : produce === 'Potato'
        ? 'Wet bacterial soft rot, dark sunken rings, shriveled skin'
        : produce === 'Cucumber'
        ? 'Yellowing soft ends, slimy sunken patches, wrinkled skin'
        : produce === 'Bell Pepper'
        ? 'Dull wrinkled walls, black fungal spots, mushy shoulder rot'
        : produce === 'Strawberry'
        ? 'Gray Botrytis fuzz, sunken mushy pockets, wilted brown calyx'
        : produce === 'Mango'
        ? 'Black anthracnose lesions, collapsed stem end, oozing pulp'
        : 'Dark slimy lesions, rubbery bending, blackened crown tips',
  },
]);

export const SAMPLE_PRODUCE_ITEMS: SampleProduceItem[] = [
  {
    id: 'sample-fresh-apple',
    label: 'Fresh Apple',
    expectedClass: 'Fresh Apple',
    expectedFreshness: 'Fresh',
    imageUrl: '/src/assets/images/sample_fresh_apple_1798019332299.jpg',
    description: 'Crisp Honeycrisp specimen with intact glossy cuticle and dry stem.',
  },
  {
    id: 'sample-rotten-apple',
    label: 'Rotten Apple',
    expectedClass: 'Rotten Apple',
    expectedFreshness: 'Rotten',
    imageUrl: '/src/assets/images/sample_rotten_apple_1798019334883.jpg',
    description: 'Necrotic brown bruising, collapsed tissue, and visible surface mycelium.',
  },
  {
    id: 'sample-fresh-banana',
    label: 'Fresh Banana',
    expectedClass: 'Fresh Banana',
    expectedFreshness: 'Fresh',
    imageUrl: '/src/assets/images/sample_fresh_banana_1798019333436.jpg',
    description: 'Three firm ripe yellow bananas with clean crown tips and even peel.',
  },
  {
    id: 'sample-rotten-banana',
    label: 'Rotten Banana',
    expectedClass: 'Rotten Banana',
    expectedFreshness: 'Rotten',
    imageUrl: '/src/assets/images/sample_rotten_banana_1798019334125.jpg',
    description: 'Extensive black mottling, shriveled stems, and softened skin.',
  },
  {
    id: 'sample-fresh-tomato',
    label: 'Fresh Tomato',
    expectedClass: 'Fresh Tomato',
    expectedFreshness: 'Fresh',
    imageUrl: '/src/assets/images/sample_fresh_tomato_1798019335562.jpg',
    description: 'Two firm vine-ripened tomatoes with glossy skin and green calyxes.',
  },
  {
    id: 'sample-rotten-strawberry',
    label: 'Rotten Strawberry',
    expectedClass: 'Rotten Strawberry',
    expectedFreshness: 'Rotten',
    imageUrl: '/src/assets/images/sample_rotten_strawberry_1798019334996.jpg',
    description: 'Cluster showing gray-white Botrytis mold, sunken dark spots, wilted leaves.',
  },
];
