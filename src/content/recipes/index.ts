import type { RecipeArticle } from '../types';

export const ALL_RECIPES: RecipeArticle[] = [
  {
    slug: 'fluffy-pancakes',
    title: 'Fluffy Everyday Pancakes (Gram-Based with Cup Equivalents)',
    description:
      'Consistent weekend pancakes using gram weights for flour, baking powder, salt, milk, and melted butter so batter thickness never drifts.',
    prepTime: '15 min',
    yieldText: '8–10 medium pancakes',
    lastUpdated: '2026-11-27',
    author: 'HashiTech Editorial Team',
    tldr: [
      'Weighing 190 g flour and 12.0 g baking powder keeps pancakes airy without metallic leavener bite.',
      'Use your 0.1 g spoon scale directly from jars for baking powder, salt, sugar, and vanilla.',
      'Let the batter rest 5 minutes while the skillet heats so flour hydrates evenly.',
    ],
    ingredients: [
      { item: 'All-purpose flour', grams: '190 g', volumeEquivalent: '1 ½ cups (spooned & leveled)' },
      { item: 'Granulated sugar', grams: '25 g', volumeEquivalent: '2 tablespoons' },
      { item: 'Baking powder', grams: '12.0 g', volumeEquivalent: '1 tablespoon' },
      { item: 'Fine table salt', grams: '3.0 g', volumeEquivalent: '½ teaspoon' },
      { item: 'Whole milk', grams: '295 g', volumeEquivalent: '1 ¼ cups (~290 ml)' },
      { item: 'Large egg (whisked)', grams: '50 g', volumeEquivalent: '1 large egg' },
      { item: 'Melted unsalted butter (cooled slightly)', grams: '42 g', volumeEquivalent: '3 tablespoons' },
      { item: 'Vanilla extract', grams: '4.2 g', volumeEquivalent: '1 teaspoon' },
    ],
    steps: [
      {
        title: 'Measure dry ingredients',
        detail:
          'Whisk 190 g all-purpose flour, 25 g sugar, 12.0 g baking powder, and 3.0 g fine salt in a mixing bowl. Using the 0.1 g spoon scale for baking powder and salt avoids accidentally double-dosing.',
      },
      {
        title: 'Combine wet ingredients',
        detail:
          'In a small pitcher, whisk together 295 g milk, 1 egg (~50 g), 42 g melted butter, and 4.2 g vanilla extract.',
      },
      {
        title: 'Fold gently and rest',
        detail:
          'Pour wet into dry and stir gently until just combined—small flour lumps are good. Let the batter rest 5 minutes while preheating a lightly oiled skillet over medium heat.',
      },
      {
        title: 'Cook until golden',
        detail:
          'Scoop ~60 g batter per pancake onto the warm skillet. Flip once bubbles form and pop around the edges, then cook 1–2 minutes more until golden.',
      },
    ],
    notes: [
      'If using Diamond Crystal kosher salt instead of fine table salt, still weigh 3.0 g—it will look like roughly 1 full teaspoon by volume.',
    ],
    relatedGuideSlugs: [
      'grams-vs-cups-baking-conversion-chart',
      'measuring-small-amounts-at-0-1g',
      'how-to-use-kitchen-spoon-scale',
    ],
  },
  {
    slug: 'three-to-one-vinaigrette',
    title: 'Classic 3:1 Vinaigrette by Weight',
    description:
      'A crisp, emulsified house vinaigrette built by weighing oil (0.91 g/ml) and vinegar (1.01 g/ml) plus Dijon and salt accurately.',
    prepTime: '5 min',
    yieldText: 'About 150 g (~⅔ cup)',
    lastUpdated: '2026-11-27',
    author: 'HashiTech Editorial Team',
    tldr: [
      'A 3:1 oil-to-vinegar volume ratio translates cleanly to 81 g olive oil and 30 g vinegar because oil is lighter than water.',
      'Weigh Dijon mustard (10.0 g) and honey (7.0 g) first or after oiling the spoon head for easy release.',
    ],
    ingredients: [
      { item: 'Extra-virgin olive oil', grams: '81.0 g', volumeEquivalent: '6 tablespoons (~90 ml)' },
      { item: 'Red wine or apple cider vinegar', grams: '30.0 g', volumeEquivalent: '2 tablespoons (~30 ml)' },
      { item: 'Dijon mustard', grams: '10.0 g', volumeEquivalent: '2 teaspoons' },
      { item: 'Honey or maple syrup', grams: '7.0 g', volumeEquivalent: '1 teaspoon' },
      { item: 'Fine sea salt', grams: '2.5 g', volumeEquivalent: 'scant ½ teaspoon' },
      { item: 'Freshly cracked black pepper', grams: '0.6 g', volumeEquivalent: '¼ teaspoon' },
    ],
    steps: [
      {
        title: 'Emulsify base',
        detail:
          'In a lidded jar, combine 30.0 g vinegar, 10.0 g Dijon mustard, 7.0 g honey, 2.5 g salt, and 0.6 g black pepper.',
      },
      {
        title: 'Weigh and whisk in oil',
        detail:
          'Measure 81.0 g extra-virgin olive oil (in 3–4 quick spoon pours or directly into the jar), seal the lid, and shake vigorously for 20 seconds until glossy and thick.',
      },
    ],
    notes: [
      'Weighing olive oil first leaves a light slick in the spoon bowl so sticky honey slides out easily afterward.',
    ],
    relatedGuideSlugs: [
      'how-to-measure-liquids-by-weight',
      'how-to-use-kitchen-spoon-scale',
      'care-and-battery-guide',
    ],
  },
  {
    slug: 'one-to-one-simple-syrup',
    title: '1:1 Simple Syrup by Weight (Iced Coffee & Beverages)',
    description:
      'Because 1 cup of sugar (~200 g) and 1 cup of water (~237 g) are not equal by mass, weighing 1:1 simple syrup guarantees repeatable sweetness.',
    prepTime: '5 min',
    yieldText: '200 g syrup (~155 ml)',
    lastUpdated: '2026-11-27',
    author: 'HashiTech Editorial Team',
    tldr: [
      'True 1:1 simple syrup by weight uses equal grams of sugar (100 g) and water (100 g), producing a slightly richer syrup than 1:1 by volume.',
      'Scale up or down cleanly in seconds for iced coffee, lemonade, or pastry brushing.',
    ],
    ingredients: [
      { item: 'Granulated white sugar', grams: '100.0 g', volumeEquivalent: '½ cup' },
      { item: 'Filtered water', grams: '100.0 g', volumeEquivalent: '⅓ cup + 1 tablespoon + 1 teaspoon (~100 ml)' },
    ],
    steps: [
      {
        title: 'Combine sugar and water',
        detail:
          'Weigh 100.0 g granulated sugar and 100.0 g water into a small saucepan.',
      },
      {
        title: 'Dissolve gently',
        detail:
          'Warm over medium heat while stirring until all sugar crystals dissolve and the liquid turns completely clear—no need to boil hard.',
      },
      {
        title: 'Cool and store',
        detail:
          'Cool to room temperature, transfer to a clean glass bottle, and refrigerate for up to 3–4 weeks.',
      },
    ],
    notes: [
      'For rich 2:1 simple syrup that keeps longer in the fridge, use 150.0 g sugar to 75.0 g water.',
    ],
    relatedGuideSlugs: [
      'how-to-measure-liquids-by-weight',
      'grams-vs-cups-baking-conversion-chart',
      'coffee-and-tea-by-weight',
    ],
  },
  {
    slug: 'all-purpose-spice-rub',
    title: 'All-Purpose Dry Spice Rub (0.1 g Precision Blend)',
    description:
      'A smoky, balanced dry rub for roasted vegetables, chicken, or pork where 0.1 g spice weighing keeps cayenne heat and salt ratio exact.',
    prepTime: '5 min',
    yieldText: '56.5 g (~⅓ cup)',
    lastUpdated: '2026-11-27',
    author: 'HashiTech Editorial Team',
    tldr: [
      'Scoop straight from spice jars with a dry spoon scale to build a repeatable house blend with zero measuring spoon wash-up.',
      'Adjust cayenne in 0.2 g increments to tune heat precisely for your household.',
    ],
    ingredients: [
      { item: 'Light brown sugar', grams: '20.0 g', volumeEquivalent: '1 ½ tablespoons (packed)' },
      { item: 'Smoked paprika', grams: '14.0 g', volumeEquivalent: '2 tablespoons' },
      { item: 'Kosher salt (Morton coarse)', grams: '9.6 g', volumeEquivalent: '2 teaspoons' },
      { item: 'Garlic powder', grams: '6.0 g', volumeEquivalent: '2 teaspoons' },
      { item: 'Onion powder', grams: '4.5 g', volumeEquivalent: '1 ½ teaspoons' },
      { item: 'Black pepper (medium grind)', grams: '1.8 g', volumeEquivalent: '¾ teaspoon' },
      { item: 'Cayenne pepper', grams: '0.6 g', volumeEquivalent: '¼ teaspoon' },
    ],
    steps: [
      {
        title: 'Keep the spoon bone-dry',
        detail:
          'Make sure the removable spoon head is completely dry so ground spices do not clump or stick.',
      },
      {
        title: 'Scoop and combine in sequence',
        detail:
          'Weigh brown sugar, smoked paprika, kosher salt, garlic powder, onion powder, black pepper, and cayenne directly into a dry jar, taring cleanly between jars.',
      },
      {
        title: 'Blend thoroughly',
        detail:
          'Break up any brown sugar clumps with a fork or whisk, then seal tightly in an airtight spice jar away from stove steam.',
      },
    ],
    notes: [
      'For cayenne (0.6 g), tap gently onto the spoon over a bowl or use a carrier spice if your scale sits near its minimum wake threshold.',
    ],
    relatedGuideSlugs: [
      'measuring-small-amounts-at-0-1g',
      'how-to-use-kitchen-spoon-scale',
      'care-and-battery-guide',
    ],
  },
  {
    slug: 'cold-brew-concentrate',
    title: 'Cold Brew Coffee Concentrate (1:5 Weight Ratio)',
    description:
      'Brew smooth, low-bitterness cold brew concentrate by weighing coarse-ground coffee and cold filtered water accurately.',
    prepTime: '10 min active · 14–16 hr steep',
    yieldText: 'About 400 ml concentrate (makes 4–5 iced glasses)',
    lastUpdated: '2026-11-27',
    author: 'HashiTech Editorial Team',
    tldr: [
      'A 1:5 weight ratio (100.0 g coarse coffee to 500 g cold water) makes a rich concentrate meant to be diluted 1:1 with water or milk.',
      'Because 100 g of whole beans varies wildly by roast density, weighing avoids weak or over-extracted batches.',
    ],
    ingredients: [
      { item: 'Coarse-ground coffee (or whole beans before grinding)', grams: '100.0 g', volumeEquivalent: '~1 to 1 ¼ cups whole beans' },
      { item: 'Cold filtered water', grams: '500.0 g', volumeEquivalent: '2 cups + 2 tablespoons (~500 ml)' },
    ],
    steps: [
      {
        title: 'Weigh and grind coffee',
        detail:
          'Using your spoon scale, weigh 100.0 g of whole coffee beans in 4–5 scoops straight from the bag into your grinder hopper, then grind coarse (similar to raw sugar or sea salt).',
      },
      {
        title: 'Saturate and steep',
        detail:
          'Place grounds in a pitcher or mason jar, pour in 500.0 g cold filtered water, stir gently so all grounds are wet, cover, and steep 14–16 hours in the refrigerator.',
      },
      {
        title: 'Filter and dilute',
        detail:
          'Strain through a fine mesh sieve lined with a paper coffee filter. Serve 1 part concentrate over ice with 1 part cold water or milk.',
      },
    ],
    notes: [
      'For ready-to-drink cold brew with no dilution required, use a 1:10 ratio (50.0 g coffee to 500.0 g water).',
    ],
    relatedGuideSlugs: [
      'coffee-and-tea-by-weight',
      'how-to-measure-liquids-by-weight',
      'how-to-use-kitchen-spoon-scale',
    ],
  },
];

export function getRecipeBySlug(slug: string): RecipeArticle | undefined {
  return ALL_RECIPES.find((r) => r.slug === slug);
}
