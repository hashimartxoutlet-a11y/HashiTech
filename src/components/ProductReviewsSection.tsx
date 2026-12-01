import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { useStore } from '../data/StoreContext';
import type { StoredFile } from '../types/store';

export const ProductReviewsSection: React.FC = () => {
  const { approvedReviews, dataStore, settings } = useStore();
  const [showForm, setShowForm] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [email, setEmail] = useState('');
  const [photoFile, setPhotoFile] = useState<{
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reviewPhotos, setReviewPhotos] = useState<Record<string, StoredFile>>({});

  useEffect(() => {
    let active = true;
    const loadPhotos = async () => {
      const map: Record<string, StoredFile> = {};
      for (const r of approvedReviews) {
        if (r.photoFileId) {
          const f = await dataStore.getFile(r.photoFileId);
          if (f) map[r.photoFileId] = f;
        }
      }
      if (active) setReviewPhotos(map);
    };
    void loadPhotos();
    return () => {
      active = false;
    };
  }, [approvedReviews, dataStore]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSubmitError('Please upload a JPG, PNG, or WebP photo.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Photo must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoFile({
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitMessage(null);

    if (!authorName.trim() || !title.trim() || !body.trim()) {
      setSubmitError('Please enter your name, review headline, and review text.');
      return;
    }

    try {
      setSubmitting(true);
      let photoFileId: string | null = null;
      if (photoFile) {
        const stored = await dataStore.uploadFile(photoFile);
        photoFileId = stored.id;
      }

      await dataStore.submitReview({
        authorName,
        rating,
        title,
        body,
        photoFileId,
        orderNo: orderNo.trim() || undefined,
        email: email.trim() || undefined,
      });

      setAuthorName('');
      setRating(5);
      setTitle('');
      setBody('');
      setOrderNo('');
      setEmail('');
      setPhotoFile(null);
      setShowForm(false);
      setSubmitMessage(
        'Thank you. Your review has been queued for moderation and will appear once approved.'
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="border-t border-zinc-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-zinc-900">Customer Reviews</h2>
            <p className="mt-1 text-sm text-zinc-600">
              Only moderated customer reviews are published. Verified purchase badges match
              delivered orders.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 whitespace-nowrap self-start sm:self-auto"
          >
            {showForm ? 'Cancel' : 'Write a review'}
          </button>
        </div>

        {submitMessage && (
          <p className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900">
            {submitMessage}
          </p>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-6 space-y-4 text-xs"
          >
            <h3 className="text-sm font-semibold text-zinc-900">Submit a Product Review</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="rev-name" className="block font-medium text-zinc-700">
                  Your Name *
                </label>
                <input
                  id="rev-name"
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Jordan M."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
              </div>

              <div>
                <label htmlFor="rev-rating" className="block font-medium text-zinc-700">
                  Rating *
                </label>
                <select
                  id="rev-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                >
                  <option value={5}>5 — Excellent</option>
                  <option value={4}>4 — Good</option>
                  <option value={3}>3 — Average</option>
                  <option value={2}>2 — Fair</option>
                  <option value={1}>1 — Poor</option>
                </select>
              </div>

              <div>
                <label htmlFor="rev-title" className="block font-medium text-zinc-700">
                  Headline *
                </label>
                <input
                  id="rev-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Helpful for coffee and yeast"
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rev-body" className="block font-medium text-zinc-700">
                Review *
              </label>
              <textarea
                id="rev-body"
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share your honest experience with accuracy, cleanup, or daily use..."
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="rev-order" className="block font-medium text-zinc-700">
                  Order Number (optional, for Verified badge)
                </label>
                <input
                  id="rev-order"
                  type="text"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                  placeholder="HT-261127-XXXX"
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900"
                />
              </div>
              <div>
                <label htmlFor="rev-email" className="block font-medium text-zinc-700">
                  Checkout Email (optional, for Verified badge)
                </label>
                <input
                  id="rev-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700">Optional Photo</label>
                <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-700 hover:border-zinc-400">
                  <Upload className="h-3.5 w-3.5 text-zinc-500" />
                  <span className="truncate">
                    {photoFile ? photoFile.name : 'Upload JPG/PNG'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {submitError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Review for Moderation'}
            </button>
          </form>
        )}

        {approvedReviews.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200/80 bg-[#FAF8F5] p-6">
            <p className="text-base font-semibold text-zinc-900">Be the first to review</p>
            <p className="mt-1 text-sm text-zinc-600">
              No reviews have been published yet. Submit a review above after trying the spoon
              scale.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {approvedReviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-zinc-200/80 bg-[#FAF8F5] p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-900">{review.authorName}</span>
                  <span className="font-mono">
                    {review.rating}/5
                    {review.verifiedPurchase ? ' · Verified purchase' : ''}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-zinc-900">{review.title}</h3>
                <p className="text-sm text-zinc-700 leading-relaxed">{review.body}</p>
                {review.photoFileId && reviewPhotos[review.photoFileId] && (
                  <img
                    src={reviewPhotos[review.photoFileId].dataUrl}
                    alt={`Customer photo from ${review.authorName}`}
                    className="h-32 w-32 rounded-lg object-cover border border-zinc-200"
                    loading="lazy"
                  />
                )}
                <p className="text-[11px] text-zinc-500">
                  {new Date(review.createdAt).toLocaleDateString(settings.store.locale)}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
