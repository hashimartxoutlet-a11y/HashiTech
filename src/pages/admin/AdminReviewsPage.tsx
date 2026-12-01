import React, { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAdminAuth } from '../../data/AdminAuthContext';
import { useStore } from '../../data/StoreContext';
import type { Review, StoredFile } from '../../types/store';

export const AdminReviewsPage: React.FC = () => {
  const { dataStore, refreshStore, settings } = useStore();
  const { adminUser } = useAdminAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [photos, setPhotos] = useState<Record<string, StoredFile>>({});
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    const list = await dataStore.listAllReviews();
    setReviews(list);
    const fileMap: Record<string, StoredFile> = {};
    for (const r of list) {
      if (r.photoFileId) {
        const f = await dataStore.getFile(r.photoFileId);
        if (f) fileMap[r.photoFileId] = f;
      }
    }
    setPhotos(fileMap);
    setLoading(false);
  }, [dataStore]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleModerate = async (id: string, status: 'approved' | 'rejected') => {
    if (!adminUser) return;
    await dataStore.moderateReview(id, status, {
      name: adminUser.email,
      role: 'admin',
    });
    await refreshStore();
    await loadReviews();
  };

  const filtered = reviews.filter((r) => (filter === 'all' ? true : r.status === filter));

  return (
    <AdminShell
      title="Reviews Moderation"
      subtitle="Only approved reviews appear on the storefront. Verified purchase badge is awarded automatically only when order # and email match a Delivered order."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize ${
                filter === tab
                  ? 'bg-zinc-900 text-white'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {tab} (
              {tab === 'all'
                ? reviews.length
                : reviews.filter((r) => r.status === tab).length}
              )
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500">
            Loading reviews...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
            No reviews in this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((review) => (
              <div
                key={review.id}
                className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="font-semibold text-zinc-900">{review.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{review.rating}/5</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{review.status}</span>
                      {review.verifiedPurchase && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-teal-800">Verified purchase</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-zinc-900">{review.title}</h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleModerate(review.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerate(review.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>

                <p className="text-sm text-zinc-700 leading-relaxed">{review.body}</p>

                {review.photoFileId && photos[review.photoFileId] && (
                  <img
                    src={photos[review.photoFileId].dataUrl}
                    alt={`Submitted by ${review.authorName}`}
                    className="h-32 w-32 rounded-lg object-cover border border-zinc-200"
                  />
                )}

                <p className="text-xs text-zinc-500">
                  Submitted {new Date(review.createdAt).toLocaleString(settings.store.locale)}
                  {review.orderNo ? ` · Order ref: ${review.orderNo}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
};
