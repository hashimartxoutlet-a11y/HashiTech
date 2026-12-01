import React, { useEffect, useState } from 'react';
import { Check, Save, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAdminAuth } from '../../data/AdminAuthContext';
import { useStore } from '../../data/StoreContext';
import type { UgcSlot } from '../../types/store';

export const AdminUgcPage: React.FC = () => {
  const { ugcSlots, dataStore, refreshStore } = useStore();
  const { adminUser } = useAdminAuth();

  const [drafts, setDrafts] = useState<UgcSlot[]>([]);
  const [savedSlot, setSavedSlot] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDrafts(structuredClone(ugcSlots));
  }, [ugcSlots]);

  const updateSlot = (slotIndex: number, patch: Partial<UgcSlot>) => {
    setDrafts((prev) =>
      prev.map((slot) => (slot.slotIndex === slotIndex ? { ...slot, ...patch } : slot))
    );
  };

  const handleUploadVideo = (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const stored = await dataStore.uploadFile({
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataUrl: reader.result,
      });
      updateSlot(slotIndex, { videoUrl: stored.dataUrl });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPoster = (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const stored = await dataStore.uploadFile({
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataUrl: reader.result,
      });
      updateSlot(slotIndex, { posterUrl: stored.dataUrl });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSlot = async (slot: UgcSlot) => {
    if (!adminUser) return;
    setErrorMsg(null);
    if (!slot.videoUrl.trim() || !slot.creatorName.trim() || !slot.caption.trim()) {
      setErrorMsg(
        `Slot 0${slot.slotIndex + 1}: Creator name, caption, and video URL/file are required.`
      );
      return;
    }
    if (!slot.permissionConfirmed) {
      setErrorMsg(
        `Slot 0${slot.slotIndex + 1}: You must confirm "I have permission to use this video" before publishing.`
      );
      return;
    }

    await dataStore.updateUgcSlot(
      slot.slotIndex,
      { ...slot, filled: true },
      { name: adminUser.email, role: 'admin' }
    );
    await refreshStore();
    setSavedSlot(slot.slotIndex);
    setTimeout(() => setSavedSlot(null), 1800);
  };

  const handleClearSlot = async (slotIndex: number) => {
    if (!adminUser) return;
    await dataStore.updateUgcSlot(
      slotIndex,
      {
        creatorName: '',
        caption: '',
        videoUrl: '',
        posterUrl: '',
        permissionConfirmed: false,
        filled: false,
      },
      { name: adminUser.email, role: 'admin' }
    );
    await refreshStore();
  };

  return (
    <AdminShell
      title="UGC Video Slots (6 Vertical 9:16 Slots)"
      subtitle="Only filled slots with explicit creator permission confirmation appear on the product page."
    >
      <div className="space-y-4">
        {errorMsg && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {errorMsg}
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {drafts.map((slot) => (
            <div
              key={slot.slotIndex}
              className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-zinc-200/80 pb-2.5">
                <span className="font-semibold text-zinc-900">
                  Slot 0{slot.slotIndex + 1} · {slot.filled ? 'Published' : 'Empty'}
                </span>
                <div className="flex items-center gap-2">
                  {slot.filled && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(slot.slotIndex)}
                      className="inline-flex items-center gap-1 text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveSlot(slot)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-800"
                  >
                    {savedSlot === slot.slotIndex ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Saved
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" /> Publish Slot
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-zinc-600">Creator Name *</label>
                  <input
                    type="text"
                    value={slot.creatorName}
                    onChange={(e) =>
                      updateSlot(slot.slotIndex, { creatorName: e.target.value })
                    }
                    placeholder="@homebaker"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-zinc-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-600">Caption *</label>
                  <input
                    type="text"
                    value={slot.caption}
                    onChange={(e) => updateSlot(slot.slotIndex, { caption: e.target.value })}
                    placeholder="Measuring 7 g yeast..."
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-zinc-600">
                  Video URL or Upload (MP4/WebM) *
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={slot.videoUrl}
                    onChange={(e) => updateSlot(slot.slotIndex, { videoUrl: e.target.value })}
                    placeholder="https://... or upload"
                    className="flex-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-zinc-900"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-300 bg-[#FAF8F5] px-2.5 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100">
                    <Upload className="h-3.5 w-3.5" />
                    Video
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(e) => handleUploadVideo(slot.slotIndex, e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-medium text-zinc-600">Poster Image URL or Upload</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={slot.posterUrl}
                    onChange={(e) => updateSlot(slot.slotIndex, { posterUrl: e.target.value })}
                    placeholder="https://... or upload"
                    className="flex-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-zinc-900"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-300 bg-[#FAF8F5] px-2.5 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100">
                    <Upload className="h-3.5 w-3.5" />
                    Poster
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadPoster(slot.slotIndex, e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 font-medium text-zinc-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={slot.permissionConfirmed}
                  onChange={(e) =>
                    updateSlot(slot.slotIndex, { permissionConfirmed: e.target.checked })
                  }
                />
                <span>I have permission to use this video *</span>
              </label>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
};
