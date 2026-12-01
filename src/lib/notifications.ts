import type { Order } from '../types/store';

export type NotificationEvent =
  | 'order_received'
  | 'proof_received'
  | 'verified'
  | 'needs_info'
  | 'rejected'
  | 'shipped'
  | 'refunded';

export interface NotificationMessage {
  id: string;
  event: NotificationEvent;
  orderNo: string;
  toEmail: string;
  subject: string;
  body: string;
  createdAt: string;
  stub: true;
}

export interface NotificationService {
  send(event: NotificationEvent, order: Order, extra?: { reason?: string }): NotificationMessage;
  listSent(): NotificationMessage[];
}

const LOG_STORAGE_KEY = 'hashitech_notification_stubs_v1';

export function buildNotificationTemplate(
  event: NotificationEvent,
  order: Order,
  extra?: { reason?: string }
): { subject: string; body: string } {
  switch (event) {
    case 'order_received':
      return {
        subject: `Order ${order.orderNo} received — Payment verification required`,
        body: `We received order ${order.orderNo} for $${order.totalUsd.toFixed(
          2
        )} USD (Reference: ${
          order.paymentReferenceCode
        }). Your order is not confirmed and will not ship until we verify your payment. Please complete payment and upload your proof within ${
          order.holdExpiresAt
        }.`,
      };
    case 'proof_received':
      return {
        subject: `Payment proof received for order ${order.orderNo}`,
        body: `We received your payment proof (${
          order.proof?.txidOrRef ?? 'reference submitted'
        }) for order ${
          order.orderNo
        }. Our team reviews payments manually (typically within 24 hours). Your order remains Pending Payment Verification until approved.`,
      };
    case 'verified':
      return {
        subject: `Payment verified — Order ${order.orderNo} is ready for fulfillment`,
        body: `Your payment for order ${order.orderNo} has been verified. Fulfillment processing takes 1–3 business days, with estimated US delivery 5–12 business days from today.`,
      };
    case 'needs_info':
      return {
        subject: `Action needed on payment for order ${order.orderNo}`,
        body: `We need additional payment information for order ${order.orderNo}.${
          extra?.reason ? ` Note: ${extra.reason}` : ''
        } Please return to your payment page to upload updated confirmation details.`,
      };
    case 'rejected':
      return {
        subject: `Payment could not be verified for order ${order.orderNo}`,
        body: `Order ${order.orderNo} has been marked Payment Rejected.${
          extra?.reason ? ` Reason: ${extra.reason}` : ''
        } Contact support if you believe this is an error.`,
      };
    case 'shipped':
      return {
        subject: `Order ${order.orderNo} has shipped`,
        body: `Your order ${order.orderNo} has shipped.${
          order.trackingNumber ? ` Tracking number: ${order.trackingNumber}.` : ''
        }`,
      };
    case 'refunded':
      return {
        subject: `Refund processed for order ${order.orderNo}`,
        body: `A refund for order ${order.orderNo} ($${order.totalUsd.toFixed(
          2
        )} USD) has been marked Refunded.${
          extra?.reason ? ` Note: ${extra.reason}` : ''
        }`,
      };
  }
}

class StubNotificationService implements NotificationService {
  private memoryLogs: NotificationMessage[] = [];

  private loadLogs(): NotificationMessage[] {
    if (typeof window === 'undefined') return this.memoryLogs;
    try {
      const raw = window.localStorage.getItem(LOG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as NotificationMessage[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return this.memoryLogs;
  }

  private saveLogs(logs: NotificationMessage[]): void {
    this.memoryLogs = logs;
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs.slice(0, 100)));
    } catch {
      // ignore storage errors
    }
  }

  send(event: NotificationEvent, order: Order, extra?: { reason?: string }): NotificationMessage {
    const template = buildNotificationTemplate(event, order, extra);
    const msg: NotificationMessage = {
      id: `NTF_${Date.now().toString(36).toUpperCase()}`,
      event,
      orderNo: order.orderNo,
      toEmail: order.email,
      subject: template.subject,
      body: template.body,
      createdAt: new Date().toISOString(),
      stub: true,
    };
    const next = [msg, ...this.loadLogs()];
    this.saveLogs(next);
    return msg;
  }

  listSent(): NotificationMessage[] {
    return this.loadLogs();
  }
}

export const notificationService: NotificationService = new StubNotificationService();
