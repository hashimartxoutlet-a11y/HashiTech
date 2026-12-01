import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { GalleryImageSlot, ProductVariant } from '../types/store';
import { isLightHex } from '../lib/variantStock';

interface ProductGalleryProps {
  slots: GalleryImageSlot[];
  selectedVariant: ProductVariant;
  productName: string;
}

const NeutralPlaceholderDiagram: React.FC<{
  slot: GalleryImageSlot;
  variant: ProductVariant;
}> = ({ slot, variant }) => {
  const accentFill = variant.hex;
  const isLight = isLightHex(accentFill);
  const strokeColor = isLight ? '#52525B' : accentFill;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#F2EFE9] p-6 select-none">
      {/* Subtle technical grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(24,24,27,0.16) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-xs">
        {/* Clean schematic silhouette matching slot */}
        <svg
          viewBox="0 0 240 120"
          className="h-32 w-60 drop-shadow-xs"
          role="img"
          aria-label={slot.alt}
        >
          {/* Spoon head */}
          {slot.slotIndex === 1 ? (
            <>
              <ellipse
                cx="56"
                cy="60"
                rx="34"
                ry="22"
                fill={accentFill}
                stroke="#27272A"
                strokeWidth="2"
              />
              <line
                x1="96"
                y1="60"
                x2="118"
                y2="60"
                stroke="#0F766E"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <rect
                x="122"
                y="46"
                width="96"
                height="28"
                rx="14"
                fill="#FFFFFF"
                stroke="#27272A"
                strokeWidth="2"
              />
              <rect x="142" y="52" width="38" height="16" rx="3" fill="#E4E4E7" />
              <text
                x="161"
                y="63"
                textAnchor="middle"
                fontSize="9"
                fontFamily="monospace"
                fill="#18181B"
              >
                0.0 g
              </text>
            </>
          ) : slot.slotIndex === 2 ? (
            <>
              <rect
                x="40"
                y="34"
                width="160"
                height="52"
                rx="14"
                fill="#FFFFFF"
                stroke="#27272A"
                strokeWidth="2"
              />
              <rect
                x="62"
                y="44"
                width="82"
                height="32"
                rx="4"
                fill="#18181B"
              />
              <text
                x="103"
                y="65"
                textAnchor="middle"
                fontSize="14"
                fontFamily="monospace"
                fill="#5EEAD4"
              >
                12.4 g
              </text>
              <circle cx="164" cy="60" r="8" fill={strokeColor} opacity="0.85" />
              <circle cx="184" cy="60" r="5" fill="#D4D4D8" />
            </>
          ) : slot.slotIndex === 5 ? (
            <>
              <rect
                x="48"
                y="24"
                width="144"
                height="72"
                rx="8"
                fill="#FFFFFF"
                stroke="#27272A"
                strokeWidth="1.75"
              />
              <text
                x="120"
                y="56"
                textAnchor="middle"
                fontSize="11"
                fontFamily="monospace"
                fill="#18181B"
              >
                250 × 200 × 40 mm
              </text>
              <text
                x="120"
                y="74"
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="sans-serif"
                fill="#52525B"
              >
                ≈9.8 × 7.9 × 1.6 in · CR2032
              </text>
            </>
          ) : (
            <>
              {/* Full measuring spoon scale silhouette */}
              <path
                d="M36 60 C36 40, 84 40, 98 54 L204 50 C214 50, 218 55, 218 60 C218 65, 214 70, 204 70 L98 66 C84 80, 36 80, 36 60 Z"
                fill={accentFill}
                stroke="#27272A"
                strokeWidth="2"
              />
              <rect x="128" y="53" width="44" height="14" rx="3" fill="#18181B" />
              <text
                x="150"
                y="63"
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="monospace"
                fill="#5EEAD4"
              >
                0.1g
              </text>
              <circle cx="186" cy="60" r="3.5" fill={isLight ? '#0F766E' : '#FFFFFF'} />
            </>
          )}
        </svg>

        <p className="mt-3 text-sm font-semibold text-zinc-900">{slot.label}</p>
        <p className="mt-1 text-xs text-zinc-600">
          {variant.label} ({variant.variantSku}) · Neutral placeholder until studio photo is uploaded
        </p>
      </div>
    </div>
  );
};

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  slots,
  selectedVariant,
  productName,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const safeSlots = slots.slice(0, 6);
  const activeSlot = safeSlots[activeIndex] ?? safeSlots[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? safeSlots.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === safeSlots.length - 1 ? 0 : prev + 1));
  };

  const renderSlotVisual = (slot: GalleryImageSlot) => {
    const hasCustomUrl = Boolean(slot.url) && !failedImages[slot.slotIndex];
    if (hasCustomUrl && slot.url) {
      return (
        <img
          src={slot.url}
          alt={slot.alt || `${productName} - ${slot.label}`}
          referrerPolicy="no-referrer"
          loading={slot.slotIndex === 0 ? 'eager' : 'lazy'}
          onError={() =>
            setFailedImages((prev) => ({ ...prev, [slot.slotIndex]: true }))
          }
          className="h-full w-full object-cover"
        />
      );
    }
    return <NeutralPlaceholderDiagram slot={slot} variant={selectedVariant} />;
  };

  return (
    <div className="space-y-4">
      {/* Main aspect-ratio-locked frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-200/80 bg-[#F2EFE9]">
        {activeSlot && renderSlotVisual(activeSlot)}

        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/90 text-zinc-800 border border-zinc-200 hover:bg-white transition-colors"
            aria-label="Previous product image"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/90 text-zinc-800 border border-zinc-200 hover:bg-white transition-colors"
            aria-label="Next product image"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/90 text-zinc-800 border border-zinc-200 hover:bg-white transition-colors"
            aria-label="Zoom product image"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        <div className="absolute bottom-3 left-4 z-20 rounded-md bg-white/90 px-2.5 py-1 text-xs font-mono text-zinc-700 border border-zinc-200 tabular-nums">
          {activeIndex + 1} / {safeSlots.length}
        </div>
      </div>

      {/* Swipeable / scrollable thumbnail strip */}
      <div
        className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory"
        role="tablist"
        aria-label="Product gallery thumbnails"
      >
        {safeSlots.map((slot, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slot.slotIndex}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`View ${slot.label}`}
              onClick={() => setActiveIndex(idx)}
              className={`group relative aspect-[4/3] w-24 shrink-0 snap-start overflow-hidden rounded-xl border transition-all ${
                isActive
                  ? 'border-teal-700 ring-2 ring-teal-700/20'
                  : 'border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {slot.url && !failedImages[slot.slotIndex] ? (
                <img
                  src={slot.url}
                  alt={slot.alt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#F2EFE9] px-1.5 text-center">
                  <span className="font-mono text-[10px] font-medium text-zinc-500">
                    0{idx + 1}
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-tight text-zinc-700">
                    {slot.label}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Zoom lightbox */}
      {zoomOpen && activeSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product view"
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-[#FAF8F5] shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3 bg-white">
              <p className="text-sm font-medium text-zinc-900">
                {activeSlot.label} — {selectedVariant.label}
              </p>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                aria-label="Close zoom view"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-[4/3] w-full">{renderSlotVisual(activeSlot)}</div>
          </div>
        </div>
      )}
    </div>
  );
};
