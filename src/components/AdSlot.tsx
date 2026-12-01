import React from 'react';
import { useStore } from '../data/StoreContext';

interface AdSlotProps {
  slotId: string;
  placement: 'guide' | 'recipe';
}

/**
 * AdSense reservation slot (Section 15):
 * - Feature-flagged OFF by default (`settings.adSlotEnabled === false`)
 * - Renders nothing (no empty box, no script) when disabled
 * - Only intended for guide and recipe pages (never checkout, payment, order status, admin, or legal)
 */
export const AdSlot: React.FC<AdSlotProps> = ({ slotId, placement }) => {
  const { settings } = useStore();

  if (!settings.adSlotEnabled) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement slot"
      data-ad-slot={slotId}
      data-ad-placement={placement}
      className="my-8 flex h-[250px] w-full items-center justify-center rounded-xl border border-zinc-200/80 bg-[#F2EFE9]/70 text-xs text-zinc-500"
    >
      <span>Ad reservation ({placement} · {slotId})</span>
    </aside>
  );
};
