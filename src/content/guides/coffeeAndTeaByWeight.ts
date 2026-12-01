import type { GuideArticle } from '../types';

export const coffeeAndTeaByWeight: GuideArticle = {
  slug: 'coffee-and-tea-by-weight',
  title: 'Coffee & Tea by Weight: Dose Ratios for Home Brewing',
  description:
    'Why coffee scoops and tea teaspoons mislead your morning cup, and how to dose beans, grounds, and loose tea leaves to 0.1 g for repeatable extraction.',
  category: 'Coffee & Tea',
  readTimeMinutes: 8,
  lastUpdated: '2026-11-27',
  author: 'HashiTech Editorial Team',
  tldr: [
    'Dark-roasted coffee beans are puffier and lighter per scoop than dense light-roasted beans—volume scoops can vary by 25% or more.',
    'Start with a 1:16 coffee-to-water ratio by weight (e.g., 15.0 g coffee to 240 g water) and adjust in 0.5 g to 1.0 g steps.',
    'Whole loose-leaf teas like fluffy white peony or rolled oolong pearls vary dramatically in volume per gram; 0.1 g dosing keeps bitterness out.',
    'Scoop whole beans straight from the bag into the spoon scale before transferring to your grinder hopper.',
  ],
  sections: [
    {
      id: 'why-coffee-scoops-fail',
      heading: 'Why Coffee Scoops Vary Between Roasts and Origins',
      paragraphs: [
        'Every bag of coffee includes a well-meaning suggestion like "use two level tablespoons per six ounces of water." In practice, two tablespoons of coffee can taste wonderfully balanced on Monday and surprisingly weak or overly bitter on Friday when you open a new bag. The culprit is roast density.',
        'During roasting, coffee beans lose moisture and puff outward as internal gases expand. A dense, high-elevation washed Ethiopian light roast takes up noticeably less space per gram than a dark French roast whose cellular structure has expanded like popcorn. A level standard coffee scoop might hold 11.5 g of light-roast whole beans, 9.0 g of dark-roast whole beans, or 10.2 g of medium-grind coffee. That swing alone shifts your brew strength by nearly 25 percent before a single drop of hot water touches the grounds.',
        'Weighing your coffee dose to 0.1 g before grinding removes that variable completely. Because a single coffee bean weighs roughly 0.12 g to 0.18 g, a 0.1 g spoon scale lets you hit 15.0 g or 18.0 g down to the individual bean.',
      ],
    },
    {
      id: 'coffee-brew-ratio-chart',
      heading: 'Everyday Coffee Brew Ratios by Weight',
      paragraphs: [
        'Specialty brewers express recipes as a simple weight ratio of dry coffee to brewing water. Because water weighs roughly 1 g per ml (and 1 US fluid ounce of water weighs about 29.6 g), you can calculate your ideal dry coffee dose in seconds for any mug size or carafe.',
        'For filter drip, pour-over, and AeroPress, a 1:16 ratio (roughly 62.5 g coffee per liter, or 15.0 g per 240 g water) offers a clean, sweet baseline. If a cup tastes thin or hollow, tighten the ratio slightly to 1:15 (more coffee). If it tastes heavy, muddy, or astringent, open the ratio to 1:17 or coarsen your grind slightly.',
      ],
      table: {
        caption: 'Recommended coffee-to-water weight ratios (starting baselines)',
        headers: ['Brew Method', 'Target Ratio', 'Single Cup Water', 'Dry Coffee Dose', 'Notes'],
        rows: [
          ['Pour-over (V60 / Chemex)', '1 : 16', '240 g (~8 fl oz)', '15.0 g', 'Adjust +/- 0.5 g to taste'],
          ['Automatic drip maker (4-cup)', '1 : 16.5', '600 g (~20 fl oz)', '36.4 g', 'Weigh beans in 2–3 scoops'],
          ['French press (immersion)', '1 : 15', '300 g (~10 fl oz)', '20.0 g', 'Coarse grind, 4-minute steep'],
          ['AeroPress (standard)', '1 : 15', '225 g (~7.6 fl oz)', '15.0 g', 'Medium-fine grind'],
          ['Espresso (double shot input)', '1 : 2 output', '36 g – 40 g yield', '18.0 g', '0.1 g precision critical'],
          ['Cold brew concentrate', '1 : 5', '500 g (~17 fl oz)', '100.0 g', 'Dilute 1:1 when serving'],
        ],
      },
    },
    {
      id: 'loose-leaf-tea-dosing',
      heading: 'Measuring Loose-Leaf Tea Without Guesswork',
      paragraphs: [
        'If coffee roast density varies by 25 percent, loose-leaf tea density varies by 300 percent. A teaspoon of dense, tightly rolled Taiwanese oolong pearls or gunpowder green tea can weigh 4.0 g to 5.0 g, whereas an identical teaspoon of airy, broad-leaf silver needle or Bai Mudan white tea might weigh barely 0.8 g to 1.2 g. Following a generic "1 teaspoon per cup" instruction produces weak, watery white tea and overwhelmingly astringent oolong.',
        'Weighing tea leaves in 0.1 g increments lets you brew every style consistently. Most Western-style mugs (240 g / 8 fl oz water) thrive on 2.0 g to 3.0 g of dry tea leaf, while concentrated gaiwan or gongfu infusions use 4.0 g to 6.0 g in 100 g of water for flash steeps. With a spoon scale, you simply scoop straight from your tea tin, check the 0.1 g readout, and tip the leaves into your infuser basket.',
      ],
      table: {
        caption: 'Loose-leaf tea weight baselines per 240 g (8 fl oz) mug',
        headers: ['Tea Style', 'Dry Leaf Weight', 'Water Temp Guide', 'Approx. Volume Note'],
        rows: [
          ['Green tea (Sencha / Longjing)', '2.5 g – 3.0 g', '165–175 °F (75–80 °C)', '1 to 1.5 tsp depending on leaf cut'],
          ['White tea (Bai Mudan)', '2.5 g – 3.5 g', '175–185 °F (80–85 °C)', 'Up to 2 tbsp due to fluffy leaves'],
          ['Rolled Oolong', '3.0 g – 4.0 g', '190–205 °F (88–96 °C)', 'Under 1 tsp because leaves are dense'],
          ['Black tea (Assam / Earl Grey)', '2.5 g – 3.0 g', '205–212 °F (96–100 °C)', '1 level tsp broken leaf'],
          ['Herbal tisane (chamomile / mint)', '2.0 g – 3.0 g', '212 °F (100 °C)', '1 to 2 tbsp whole blossoms/leaves'],
        ],
      },
    },
    {
      id: 'workflow-tips-for-morning-prep',
      heading: 'Fast Morning Workflow with a Spoon Scale',
      paragraphs: [
        'One reason people abandon flat coffee scales during busy weekday mornings is counter clutter: pulling out a scale, placing a dosing cup on top, taring, scooping beans, pouring into the grinder, and putting everything away. A measuring spoon scale combines the scoop and the scale into one grab-and-go tool that fits inside a canister lid or beside your kettle.',
        'Keep the spoon scale completely dry when handling roasted beans and tea leaves so fine chaff and dust brush off easily. After dosing, wipe the spoon head with a clean dry brush or paper towel; only detach and wash the head when switching from oily flavored coffees or sticky syrups.',
        'If your favorite single mug takes 18.0 g of beans and your spoon bowl holds roughly 12–14 g of whole medium-roast beans in a heaped scoop, dose in two fast passes: weigh 10.0 g first and drop it into the hopper, then scoop the remaining 8.0 g (or tare once on the spoon if your hopper is narrow and pour straight in). Practicing twice builds automatic muscle memory.',
      ],
    },
    {
      id: 'hot-vs-iced-ratio-scaling',
      heading: 'Scaling Coffee & Tea Weight for Iced Drinks',
      paragraphs: [
        'Iced coffee and iced tea turn watery whenever people brew at standard hot-drink strength and simply pour over ice cubes. As ice melts, it dilutes the drink by 30 to 40 percent. By weighing both your dry dose and your ice water, you can maintain crisp flavor from the first sip to the last.',
        'For Japanese-style flash-brewed iced pour-over coffee, keep your total liquid ratio near 1:16, but split the water weight between ice in the server and hot brewing water. For example, place 100 g of ice cubes in your carafe and brew 15.0 g of coffee with 140 g of hot water (200 °F / 93 °C) directly over the ice. Because the dry coffee weight stays anchored at 15.0 g against 240 g total water mass, your drink hits full aromatic intensity without tasting thin.',
        'The same logic applies to iced tea concentrates. Steep 6.0 g of loose black or hibiscus-berry tea in 240 g of hot water for 4 to 5 minutes, remove the leaves cleanly, and pour directly over a tall tumbler packed with 200 g of ice. The chilled dilution lands right around 1:73 by mass—clean, bright, and never bitter from double-steeping leaves too long.',
      ],
    },
    {
      id: 'roast-age-decaf-and-storage',
      heading: 'How Bean Freshness, Decaf Processing, and Humidity Affect Your Dose',
      paragraphs: [
        'Even within the same roaster and bag size, beans behave differently over a four-week shelf life. Freshly roasted coffee degasses carbon dioxide rapidly during the first week, which slightly affects extraction speed—meaning an 18.0 g dose at day 5 flows differently than 18.0 g at day 21, even though the mass is identical. Keeping the dry dose locked to the tenth of a gram guarantees you only adjust one variable (grind setting) when dialing in a new bag.',
        'Decaffeinated coffees—whether Swiss Water, sugarcane ethyl acetate, or CO2 processed—tend to absorb moisture more readily and fracture into finer particles during grinding. Weighing decaf beans to 0.1 g rather than relying on a scoop avoids accidentally overdosing denser, moisture-conditioned decaf beans that pack tighter in a volumetric tablespoon.',
        'Store both whole coffee beans and loose-leaf tea in opaque, airtight canisters away from stove steam and kettle vapor. Do not store coffee beans in the freezer for daily scooping, because repeated opening causes condensation on cold beans—adding untracked water weight and gumming up grinder burrs. A 0.1 g spoon scale lets you portion single-day or single-cup doses cleanly without exposing the whole batch to kitchen humidity.',
      ],
      bullets: [
        'Keep a sticky note inside your coffee cabinet with your exact mug weight target (e.g., "Work mug: 250 g water -> 15.6 g beans").',
        'For matcha powder, weigh 2.0 g to 2.5 g directly on a dry spoon scale—clumpy matcha varies by 50% in an un-sifted half-teaspoon.',
        'Never tare or weigh directly over a steaming kettle spout; rising steam currents push upward on the spoon bowl and cause fluctuating readings.',
      ],
    },
  ],
  relatedGuideSlugs: [
    'how-to-use-kitchen-spoon-scale',
    'measuring-small-amounts-at-0-1g',
    'care-and-battery-guide',
  ],
};
