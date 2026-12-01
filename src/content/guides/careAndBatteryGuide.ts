import type { GuideArticle } from '../types';

export const careAndBatteryGuide: GuideArticle = {
  slug: 'care-and-battery-guide',
  title: 'Care & Battery Guide: Cleaning, Handle Protection & CR2032 Safety',
  description:
    'How to clean the removable spoon head safely, why you must never submerge the LCD handle, how to replace the CR2032 button battery, and how to troubleshoot readings.',
  category: 'Care & Safety',
  readTimeMinutes: 8,
  lastUpdated: '2026-11-27',
  author: 'HashiTech Editorial Team',
  tldr: [
    'Detach the removable spoon head to wash it in warm soapy water; dry completely before reattaching.',
    'NEVER submerge the handle or LCD display in water, and never put the handle in a dishwasher.',
    'The scale is powered by 1x CR2032 button battery—replace it when digits dim or drift.',
    'BUTTON-BATTERY SAFETY: Keep CR2032 batteries away from children at all times; swallowing can cause severe internal burns and injury.',
  ],
  sections: [
    {
      id: 'cleaning-the-removable-spoon-head',
      heading: 'How to Clean the Removable Spoon Head Safely',
      paragraphs: [
        'One of the practical advantages of the HashiTech Kitchen Scale Measuring Spoon Scale is its detachable spoon head. After measuring flour, oil, honey, or wet sauces, you do not need to balance the entire electronic tool over your sink faucet. Instead, gently pull the spoon head straight off the mounting slot on the handle collar (check your included product manual for exact detachment direction and lock orientation).',
        'Once separated from the electronic handle, wash the spoon head by hand using warm water, mild dish soap, and a soft non-abrasive sponge. Pay attention to the mounting stem or tab where food residue can collect, rinse thoroughly with clean water, and dry the entire spoon head completely with a clean dish towel before snapping it back onto the handle. Moisture trapped inside the mounting socket can wick along the metal collar toward the internal load cell, so allow an extra few minutes of air drying if you just rinsed it.',
        'For dry ingredients such as coffee beans, granulated sugar, or dry spices, you often do not need water at all—a quick wipe with a dry paper towel or soft pastry brush keeps the spoon ready for the next pantry jar.',
      ],
    },
    {
      id: 'never-submerge-the-handle',
      heading: 'Why You Must Never Submerge the Handle or LCD Display',
      paragraphs: [
        'While the detachable spoon head is meant for direct contact with food and water during washing, the handle is an unsealed precision electronics housing. Inside the handle sit the strain-gauge load cell, solder joints, printed circuit board, tactile push buttons, LCD glass panel, and the CR2032 coin-cell battery holder. Submerging the handle in a sink, rinsing it directly under a running tap, or placing it in a dishwasher forces water past the button membranes and battery door.',
        'Even a small amount of water inside the handle can bridge the low-voltage circuit paths on the PCB, causing scrambled LCD segments, phantom weight readings that climb on their own, rapid battery drain, or permanent corrosion on the strain gauge. Heat and steam inside a dishwasher can also warp the handle casing and permanently cloud the LCD screen.',
        'To clean the handle, wring out a soft microfiber cloth with plain water or a drop of mild soapy water until it feels barely damp—never dripping—and wipe the handle body and screen gently. Follow immediately with a dry cloth, and never leave the handle resting in puddles near the kitchen sink.',
      ],
    },
    {
      id: 'replacing-the-cr2032-battery',
      heading: 'Replacing the 1x CR2032 Button Battery',
      paragraphs: [
        'Your spoon scale runs on one standard 3V CR2032 lithium coin-cell battery housed under the battery cover on the underside or rear of the handle (consult your included product manual for exact cover latch instructions). Because CR2032 cells gradually drop in voltage over months of standby and daily kitchen use, replacing the battery promptly when symptoms appear restores crisp display contrast and sensor stability.',
        'Before opening the battery compartment, power off the unit and make sure your hands and work surface are completely dry. Open the battery door gently without forcing plastic tabs, note which side faces upward (the flat positive "+" side marked CR2032 is typically visible face-up, though always verify the polarity diagram molded inside your battery bay), slide out the depleted cell, and insert a fresh brand-name 3V CR2032 cell firmly beneath the retention clip. Close and secure the cover completely before turning the scale back on.',
      ],
    },
    {
      id: 'button-battery-safety-warning',
      heading: 'Critical Button-Battery Safety Warning',
      paragraphs: [
        'CR2032 lithium coin batteries pose a severe ingestion hazard, especially for toddlers, young children, and household pets. If swallowed, a button battery can generate an electrical current in contact with saliva and tissue, causing catastrophic internal chemical burns in as little as two hours—even when the battery no longer holds enough charge to power a scale.',
        'Follow strict household safety practices every time you handle, store, or dispose of button batteries. Keep spare CR2032 batteries locked high out of children’s reach in their original child-resistant blister packaging. Never leave loose used batteries sitting on a kitchen counter or inside an open trash can; wrap depleted coin cells in non-conductive tape (such as electrical or packing tape) immediately upon removal and take them to a local battery recycling or hazardous-waste drop-off point in accordance with local regulations. Always verify that the battery compartment cover on the spoon scale handle is snapped shut securely before storing the scale in a kitchen drawer.',
        'If you ever suspect that a child has swallowed or inserted a button battery, seek emergency medical attention immediately—do not wait for symptoms to appear, and do not induce vomiting.',
      ],
    },
    {
      id: 'troubleshooting-inaccurate-readings',
      heading: 'Troubleshooting Erratic or Inaccurate Readings',
      paragraphs: [
        'If your spoon scale displays fluctuating numbers, fails to zero out, or reads noticeably light or heavy compared to a known weight, work through the diagnostic checklist below before assuming the load cell is damaged. Nine times out of ten, the cause is mechanical alignment, environmental airflow, or a weak battery.',
      ],
      table: {
        caption: 'Troubleshooting checklist for spoon scale accuracy & power issues',
        headers: ['Symptom', 'Most Likely Cause', 'What to Check / Fix'],
        rows: [
          ['Readings bounce +/- 0.3 g', 'Hand tremor, ceiling fan, or hood draft', 'Brace elbow against ribs, move away from vents/fans, hold handle level'],
          ['Scale reads consistently low', 'Handle tilted up or down >10°', 'Keep handle parallel to countertop during tare and reading'],
          ['Display shows dim digits or "Lo"', 'Depleted CR2032 battery', 'Replace with a fresh 3V CR2032 cell and verify "+" polarity'],
          ['Error / overload warning', 'Force exceeded 500 g capacity', 'Remove weight immediately; never press spoon into hard butter/blocks'],
          ['Numbers freeze or fail to tare', 'Loose spoon head or moisture at collar', 'Detach spoon head, dry slot thoroughly, re-seat firmly, power cycle'],
          ['Tiny 0.2 g pinch not registering', 'Scale near zero dead-band', 'Use carrier method (weigh heavier dry ingredient first, then add micro-dose)'],
        ],
      },
    },
    {
      id: 'quick-reference-weight-check',
      heading: 'Quick Home Accuracy Check Using a Clean US Nickel',
      paragraphs: [
        'Even without laboratory calibration weights sitting in your pantry, you can run a fast sanity check on your kitchen scale in ten seconds. According to United States Mint specifications, a standard modern Jefferson nickel weighs exactly 5.000 g (while a clean Lincoln cent from 1983 onward weighs 2.500 g, and a modern quarter weighs 5.670 g). Because pocket coins accumulate oils and wear slightly over decades, wipe a newer-looking nickel clean and dry before testing.',
        'Power on the scale on a still, draft-free counter or held level with your forearm braced steady, press tare so the display settles at 0.0 g, and gently place one clean US nickel into the center of the removable spoon bowl. You should see 5.0 g (or within +/- 0.1 g to 0.2 g depending on coin wear and hand stillness). Placing a second clean nickel alongside the first should shift the readout to roughly 10.0 g.',
        'Remember that the HashiTech Kitchen Scale Measuring Spoon Scale is engineered specifically for everyday culinary cooking, baking, and beverage dosing—never for medication, precious metals or jewelry, or commercial legal-for-trade transactions. If your 5.0 g sanity check falls noticeably short (for example reading 4.1 g), first check that you are holding the handle horizontal, that the removable spoon head is seated all the way into its collar, and that the CR2032 battery is fresh.',
      ],
    },
    {
      id: 'storage-and-kitchen-environment-care',
      heading: 'Drawer Storage, Heat Protection & Long-Term Care',
      paragraphs: [
        'Where you store a precision strain-gauge utensil affects its lifespan almost as much as how you wash it. Inside the handle collar sits a calibrated metal beam that flexes microscopically under load up to 500 g. Cramming the spoon scale underneath heavy cast-iron lids, meat tenderizers, or jammed metal tongs inside an overstuffed utensil drawer puts continuous sideways torque on the sensor beam and risks cracking the LCD glass.',
        'Reserve a light top-shelf slot in your utensil organizer, hang the handle cleanly on a dry pantry hook if your layout includes a hanging slot, or slide it back into a shallow protective tray away from heavy cookware. Avoid storing the unit right next to a toaster oven, dishwasher steam vent, or stove backsplash where ambient temperatures swing sharply or greasy cooking vapor condenses onto the buttons.',
        'Finally, if you plan to store the spoon scale unused for several months—for instance in a seasonal vacation home or camper kitchen—open the battery compartment and remove the CR2032 coin cell first. Storing the scale with the battery removed eliminates any risk of standby drain or long-term cell leakage, and keeps the child-safe battery tucked away in its original locked blister pack until your next trip.',
      ],
    },
  ],
  relatedGuideSlugs: [
    'how-to-use-kitchen-spoon-scale',
    'measuring-small-amounts-at-0-1g',
    'spoon-scale-vs-flat-scale-vs-measuring-spoons',
  ],
};
