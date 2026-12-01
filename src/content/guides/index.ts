import { careAndBatteryGuide } from './careAndBatteryGuide';
import { coffeeAndTeaByWeight } from './coffeeAndTeaByWeight';
import { gramsVsCupsChart } from './gramsVsCupsChart';
import { howToUseSpoonScale } from './howToUseSpoonScale';
import { measureLiquidsByWeight } from './measureLiquidsByWeight';
import { measuringSmallAmounts } from './measuringSmallAmounts';
import { spoonVsFlatScaleVsMeasuringSpoons } from './spoonVsFlatScaleVsMeasuringSpoons';
import type { GuideArticle } from '../types';

export const ALL_GUIDES: GuideArticle[] = [
  howToUseSpoonScale,
  gramsVsCupsChart,
  measureLiquidsByWeight,
  measuringSmallAmounts,
  coffeeAndTeaByWeight,
  careAndBatteryGuide,
  spoonVsFlatScaleVsMeasuringSpoons,
];

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return ALL_GUIDES.find((g) => g.slug === slug);
}
