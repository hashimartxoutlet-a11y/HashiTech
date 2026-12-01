import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  FileText,
  Upload,
} from 'lucide-react';
import { formatCurrency, isAdminPlaceholder } from '../config/store.config';
import { useStore } from '../data/StoreContext';
import { notificationService } from '../lib/notifications';
import { ORDER_STATUS_LABELS } from '../lib/orderStateMachine';
import type { Order, StoredFile, UsdtNetwork } from '../types/store';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

export const PaymentInstructionPage: React.FC = () => {
  const { orderNo } = useParams<{ orderNo: string }>();
  const { dataStore, settings } = useStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedNetwork, setSelectedNetwork] = useState<UsdtNetwork>('TRC20');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [txidOrRef, setTxidOrRef] = useState('');
  const [senderNameOrLast4, setSenderNameOrLast4] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  } | null>(null);
  const [existingProofFile, setExistingProofFile] = useState<StoredFile | null>(null);
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'saved' | 'error'>('idle');
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadOrder = async () => {
      if (!orderNo) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const found = await dataStore.getOrderByNumber(orderNo);
      if (!active) return;
      setOrder(found);
      if (found?.usdtNetwork) {
        setSelectedNetwork(found.usdtNetwork);
      }
      if (found?.proof) {
        setTxidOrRef(found.proof.txidOrRef);
        setSenderNameOrLast4(found.proof.senderNameOrLast4);
        if (found.proof.fileId) {
          const f = await dataStore.getFile(found.proof.fileId);
          if (active) setExistingProofFile(f);
        }
      }
      setLoading(false);
    };
    void loadOrder();
    return () => {
      active = false;
    };
  }, [orderNo, dataStore]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSubmitMessage(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setSubmitState('error');
      setSubmitMessage('Unsupported file type. Please upload JPG, PNG, or PDF.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setSubmitState('error');
      setSubmitMessage('File exceeds the 10 MB limit.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedFile({
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    if (!txidOrRef.trim() || !senderNameOrLast4.trim()) {
      setSubmitState('error');
      setSubmitMessage('Please enter both the TXID / confirmation number and sender details.');
      return;
    }

    try {
      setSubmitState('submitting');
      setSubmitMessage(null);

      let fileId = order.proof?.fileId ?? null;
      let fileName = order.proof?.fileName ?? null;
      if (selectedFile) {
        const stored = await dataStore.uploadFile(selectedFile);
        fileId = stored.id;
        fileName = stored.name;
        setExistingProofFile(stored);
      }

      const updated = await dataStore.submitPaymentProof(order.id, {
        txidOrRef: txidOrRef.trim(),
        networkOrBank:
          order.paymentMethod === 'usdt'
            ? selectedNetwork
            : settings.payments.bank.label,
        senderNameOrLast4: senderNameOrLast4.trim(),
        fileId,
        fileName,
        submittedAt: new Date().toISOString(),
      });

      setOrder(updated);
      notificationService.send('proof_received', updated);
      setSubmitState('saved');
      setSubmitMessage(
        'Payment proof submitted. Your order remains Pending Payment Verification until reviewed by our team.'
      );
    } catch (err) {
      setSubmitState('error');
      setSubmitMessage(err instanceof Error ? err.message : 'Unable to submit proof.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-4">
        <div className="h-8 w-64 rounded-lg bg-zinc-200/70 animate-pulse" />
        <div className="h-64 w-full rounded-2xl bg-zinc-200/70 animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Order not found</h1>
        <p className="text-sm text-zinc-600">
          We could not locate order <span className="font-mono">{orderNo}</span>. Check your order
          number or look up your order status.
        </p>
        <Link
          to="/order-status"
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Go to Order Status
        </Link>
      </div>
    );
  }

  const walletAddress = settings.payments.usdt.walletAddresses[selectedNetwork];
  const hasValidWallet = Boolean(walletAddress && !isAdminPlaceholder(walletAddress));
  const bankDetails = settings.payments.bank.details;
  const hasBankDetails = Boolean(
    bankDetails.accountHolder && bankDetails.bankName && bankDetails.accountNumber
  );

  const canSubmitProof =
    order.status === 'PENDING_PAYMENT_VERIFICATION' || order.status === 'PAYMENT_NEEDS_INFO';

  const holdDateFormatted = new Date(order.holdExpiresAt).toLocaleString(settings.store.locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      {/* Header Summary */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-zinc-500">Order {order.orderNo}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900">
            Complete &amp; Verify Payment
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            Status:{' '}
            <strong className="font-semibold text-zinc-900">
              {ORDER_STATUS_LABELS[order.status]}
            </strong>
          </p>
        </div>

        <Link
          to={`/order-status?order=${encodeURIComponent(order.orderNo)}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 whitespace-nowrap"
        >
          Track Order Status <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Explicit verification & plain-text hold notice */}
      <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-5 space-y-2 text-sm text-amber-950">
        <p className="font-semibold">
          Your order is not confirmed and will not ship until we verify your payment (typically
          within {settings.payments.verificationSlaHours} hours).
        </p>
        <p className="text-xs leading-relaxed">
          Payment hold window: {settings.payments.paymentHoldHours} hours (expires{' '}
          {holdDateFormatted}). Expired unpaid orders automatically transition to Expired /
          Cancelled.
        </p>
        {order.status === 'PAYMENT_NEEDS_INFO' && order.statusReason && (
          <p className="mt-2 rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-medium text-zinc-900">
            Admin requested more info: {order.statusReason}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Payment Instructions */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-200/80 pb-4">
            <div>
              <p className="text-xs text-zinc-500">Exact Amount Due</p>
              <p className="mt-0.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                {formatCurrency(order.totalUsd, settings.store.currency, settings.store.locale)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('amount', order.totalUsd.toFixed(2))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              {copiedKey === 'amount' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy amount
                </>
              )}
            </button>
          </div>

          {/* Reference Code */}
          <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-500">Unique Payment Reference Code</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-zinc-900">
                {order.paymentReferenceCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('ref', order.paymentReferenceCode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              {copiedKey === 'ref' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy code
                </>
              )}
            </button>
          </div>

          {order.paymentMethod === 'usdt' ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-zinc-700">Select USDT Network</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {settings.payments.usdt.networks.map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setSelectedNetwork(net)}
                      className={`rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
                        selectedNetwork === net
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {net}
                    </button>
                  ))}
                </div>
              </div>

              {hasValidWallet && walletAddress ? (
                <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-5 space-y-4">
                  <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                    <div className="rounded-xl bg-white p-3 border border-zinc-200 shrink-0">
                      <QRCodeSVG
                        value={walletAddress}
                        size={144}
                        level="M"
                        title={`USDT ${selectedNetwork} wallet QR code`}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <p className="text-xs font-medium text-zinc-500">
                        USDT ({selectedNetwork}) Deposit Address
                      </p>
                      <p className="break-all font-mono text-xs sm:text-sm font-medium text-zinc-900 bg-white rounded-lg border border-zinc-200 p-3">
                        {walletAddress}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy('wallet', walletAddress)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        {copiedKey === 'wallet' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                            Copied address
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy address
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 flex items-start gap-2.5 text-xs text-zinc-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
                  <span>
                    USDT wallet address for <strong>{selectedNetwork}</strong> is not configured in
                    Admin Settings yet. Configure wallet addresses in{' '}
                    <Link to="/admin/settings" className="font-semibold text-teal-800 underline">
                      Admin Settings
                    </Link>
                    .
                  </span>
                </div>
              )}

              <ul className="space-y-1.5 text-xs text-zinc-600 list-disc pl-4">
                <li>Network fees are paid by the sender.</li>
                <li>
                  Send only USDT on the <strong>{selectedNetwork}</strong> network. Sending on any
                  other network may result in permanent loss of funds.
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-900">
                {settings.payments.bank.label} Details
              </h2>

              {hasBankDetails ? (
                <dl className="divide-y divide-zinc-200/80 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-4 text-sm">
                  {[
                    { key: 'holder', label: 'Account Holder', value: bankDetails.accountHolder },
                    { key: 'bank', label: 'Bank Name', value: bankDetails.bankName },
                    { key: 'routing', label: 'Routing Number', value: bankDetails.routingNumber },
                    { key: 'account', label: 'Account Number', value: bankDetails.accountNumber },
                    { key: 'type', label: 'Account Type', value: bankDetails.accountType },
                    { key: 'wire', label: 'Wire / Memo Notes', value: bankDetails.wireInstructions },
                  ]
                    .filter((row) => Boolean(row.value))
                    .map((row) => (
                      <div key={row.key} className="flex items-center justify-between gap-4 py-3">
                        <dt className="text-xs text-zinc-600">{row.label}</dt>
                        <dd className="flex items-center gap-2 font-mono text-xs sm:text-sm font-medium text-zinc-900">
                          <span>{row.value}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(row.key, row.value!)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-300 bg-white text-zinc-600 hover:text-zinc-900"
                            aria-label={`Copy ${row.label}`}
                          >
                            {copiedKey === row.key ? (
                              <Check className="h-3.5 w-3.5 text-teal-700" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </dd>
                      </div>
                    ))}
                </dl>
              ) : (
                <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 flex items-start gap-2.5 text-xs text-zinc-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
                  <span>
                    US Bank Transfer account details have not been configured in Admin Settings yet.
                    Configure them in{' '}
                    <Link to="/admin/settings" className="font-semibold text-teal-800 underline">
                      Admin Settings
                    </Link>
                    .
                  </span>
                </div>
              )}

              <p className="text-xs text-zinc-600">
                Include your unique reference code{' '}
                <strong className="font-mono text-zinc-900">{order.paymentReferenceCode}</strong>{' '}
                in your bank transfer memo so we can match your payment.
              </p>
            </div>
          )}
        </div>

        {/* Right: Proof Submission */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Submit Payment Proof</h2>
            <p className="mt-1 text-xs text-zinc-600">
              After sending payment, submit your confirmation details below. Status remains Pending
              Payment Verification until verified.
            </p>
          </div>

          {order.proof && (
            <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 space-y-1.5 text-xs">
              <p className="font-semibold text-zinc-900">Latest Submitted Proof</p>
              <p className="text-zinc-600">
                TXID / Ref: <span className="font-mono text-zinc-900">{order.proof.txidOrRef}</span>
              </p>
              <p className="text-zinc-600">
                Sender: <span className="text-zinc-900">{order.proof.senderNameOrLast4}</span>
              </p>
              <p className="text-zinc-600">
                Submitted:{' '}
                <span className="text-zinc-900">
                  {new Date(order.proof.submittedAt).toLocaleString(settings.store.locale)}
                </span>
              </p>
              {existingProofFile && (
                <div className="pt-1 flex items-center gap-2 text-teal-800">
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{existingProofFile.name}</span>
                </div>
              )}
            </div>
          )}

          {canSubmitProof ? (
            <form onSubmit={handleProofSubmit} className="space-y-4">
              <div>
                <label htmlFor="proof-txid" className="block text-xs font-medium text-zinc-700">
                  {order.paymentMethod === 'usdt'
                    ? 'Transaction Hash (TXID) *'
                    : 'Bank Confirmation / Trace Number *'}
                </label>
                <input
                  id="proof-txid"
                  type="text"
                  required
                  value={txidOrRef}
                  onChange={(e) => setTxidOrRef(e.target.value)}
                  placeholder={order.paymentMethod === 'usdt' ? '0x... or Tron TXID' : 'ACH-123456'}
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 font-mono text-xs sm:text-sm text-zinc-900"
                />
              </div>

              <div>
                <label htmlFor="proof-sender" className="block text-xs font-medium text-zinc-700">
                  {order.paymentMethod === 'usdt'
                    ? 'Payer Name or Last 4 of Sender Wallet *'
                    : 'Payer Name or Last 4 of Sender Account *'}
                </label>
                <input
                  id="proof-sender"
                  type="text"
                  required
                  value={senderNameOrLast4}
                  onChange={(e) => setSenderNameOrLast4(e.target.value)}
                  placeholder="Jordan Smith / ...8F3A"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div>
                <label htmlFor="proof-file" className="block text-xs font-medium text-zinc-700">
                  Receipt Screenshot or PDF (JPG, PNG, PDF · max 10 MB)
                </label>
                <label
                  htmlFor="proof-file"
                  className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-[#FAF8F5] px-4 py-4 text-xs font-medium text-zinc-700 hover:border-zinc-400"
                >
                  <Upload className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : 'Choose receipt file (optional)'}
                  </span>
                  <input
                    id="proof-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>

              {submitMessage && (
                <p
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    submitState === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-teal-200 bg-teal-50 text-teal-900'
                  }`}
                >
                  {submitMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={submitState === 'submitting'}
                className="w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 transition-colors"
              >
                {submitState === 'submitting'
                  ? 'Submitting proof...'
                  : order.proof
                  ? 'Update Payment Proof'
                  : 'Submit Payment Proof'}
              </button>
            </form>
          ) : (
            <p className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 text-xs text-zinc-600">
              Proof submission is closed while this order is{' '}
              <strong>{ORDER_STATUS_LABELS[order.status]}</strong>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
