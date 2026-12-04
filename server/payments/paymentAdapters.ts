import crypto from 'node:crypto';
import type express from 'express';

export interface PaymentMethodDescriptor {
  id: string;
  gatewayId: string;
  labelEn: string;
  labelAr: string;
  type: 'card' | 'apple_pay' | 'google_pay' | 'local_wallet' | 'bank_transfer' | 'cash';
  global: boolean;
}

export interface PaymentIntentRequest {
  rideId: string;
  amount: number;
  currency: string;
  countryCode: string;
  methodId: string;
  customerEmail?: string;
}

export interface PaymentIntentRecord {
  intentId: string;
  gatewayId: string;
  rideId: string;
  amount: number;
  currency: string;
  countryCode: string;
  methodId: string;
  status: 'requires_confirmation' | 'succeeded' | 'refunded' | 'failed';
  createdAtUtc: string;
  updatedAtUtc: string;
}

/**
 * Adapter Pattern interface for global + country-specific payment gateways.
 */
export interface PaymentGatewayAdapter {
  readonly id: string;
  readonly displayNameEn: string;
  readonly displayNameAr: string;
  readonly isGlobalDefault: boolean;
  readonly supportedCountries: readonly string[] | '*';
  readonly methods: readonly PaymentMethodDescriptor[];
  supports(countryCode: string, currency: string): boolean;
  createIntent(req: PaymentIntentRequest): Promise<PaymentIntentRecord>;
  confirmIntent(intentId: string): Promise<PaymentIntentRecord | null>;
  refundIntent(intentId: string): Promise<PaymentIntentRecord | null>;
}

abstract class InMemoryAdapterBase implements PaymentGatewayAdapter {
  abstract readonly id: string;
  abstract readonly displayNameEn: string;
  abstract readonly displayNameAr: string;
  abstract readonly isGlobalDefault: boolean;
  abstract readonly supportedCountries: readonly string[] | '*';
  abstract readonly methods: readonly PaymentMethodDescriptor[];

  protected readonly intents = new Map<string, PaymentIntentRecord>();

  supports(countryCode: string, currency: string): boolean {
    if (!/^[A-Z]{3}$/.test(currency.trim().toUpperCase())) return false;
    if (this.supportedCountries === '*') return true;
    return this.supportedCountries.includes(countryCode.trim().toUpperCase());
  }

  async createIntent(req: PaymentIntentRequest): Promise<PaymentIntentRecord> {
    const nowUtc = new Date().toISOString();
    const intentId = `pi_${this.id}_${crypto.randomBytes(6).toString('hex')}`;
    const record: PaymentIntentRecord = {
      intentId,
      gatewayId: this.id,
      rideId: req.rideId,
      amount: Number(req.amount.toFixed(2)),
      currency: req.currency.trim().toUpperCase(),
      countryCode: req.countryCode.trim().toUpperCase() || 'GLOBAL',
      methodId: req.methodId,
      status: 'requires_confirmation',
      createdAtUtc: nowUtc,
      updatedAtUtc: nowUtc,
    };
    this.intents.set(intentId, record);
    return record;
  }

  async confirmIntent(intentId: string): Promise<PaymentIntentRecord | null> {
    const existing = this.intents.get(intentId);
    if (!existing) return null;
    existing.status = 'succeeded';
    existing.updatedAtUtc = new Date().toISOString();
    return existing;
  }

  async refundIntent(intentId: string): Promise<PaymentIntentRecord | null> {
    const existing = this.intents.get(intentId);
    if (!existing) return null;
    existing.status = 'refunded';
    existing.updatedAtUtc = new Date().toISOString();
    return existing;
  }
}

/**
 * Default worldwide gateway: International Cards, Apple Pay & Google Pay in all countries.
 */
export class StripeGlobalAdapter extends InMemoryAdapterBase {
  readonly id = 'stripe';
  readonly displayNameEn = 'Stripe Global';
  readonly displayNameAr = 'سترايب العالمي (Stripe)';
  readonly isGlobalDefault = true;
  readonly supportedCountries = '*' as const;
  readonly methods: readonly PaymentMethodDescriptor[] = [
    {
      id: 'stripe_card',
      gatewayId: 'stripe',
      labelEn: 'International Card (Visa / Mastercard / Amex)',
      labelAr: 'بطاقة بنكية دولية (Visa / Mastercard)',
      type: 'card',
      global: true,
    },
    {
      id: 'apple_pay',
      gatewayId: 'stripe',
      labelEn: 'Apple Pay',
      labelAr: 'Apple Pay',
      type: 'apple_pay',
      global: true,
    },
    {
      id: 'google_pay',
      gatewayId: 'stripe',
      labelEn: 'Google Pay',
      labelAr: 'Google Pay',
      type: 'google_pay',
      global: true,
    },
  ];
}

/**
 * GCC local payment adapters (auto-attached for SA, KW, AE, QA, BH, OM).
 */
export class GccLocalPaymentAdapter extends InMemoryAdapterBase {
  readonly id = 'gcc_local';
  readonly displayNameEn = 'GCC Local Payments (Mada / KNET / STC Pay)';
  readonly displayNameAr = 'مدفوعات الخليج المحلية (مدى / KNET / STC Pay)';
  readonly isGlobalDefault = false;
  readonly supportedCountries = ['SA', 'KW', 'AE', 'QA', 'BH', 'OM'] as const;
  readonly methods: readonly PaymentMethodDescriptor[] = [
    {
      id: 'mada',
      gatewayId: 'gcc_local',
      labelEn: 'Mada / Local Debit',
      labelAr: 'بطاقة مدى / الدفع المحلي',
      type: 'card',
      global: false,
    },
    {
      id: 'stc_pay',
      gatewayId: 'gcc_local',
      labelEn: 'STC Pay / KNET Wallet',
      labelAr: 'محفظة STC Pay / KNET',
      type: 'local_wallet',
      global: false,
    },
  ];
}

/**
 * European local payment adapter (auto-attached for DE, FR, NL, ES, IT, AT, BE).
 */
export class EuropeSepaAdapter extends InMemoryAdapterBase {
  readonly id = 'eu_sepa';
  readonly displayNameEn = 'SEPA & European Local Payments';
  readonly displayNameAr = 'التحويل الأوروبي SEPA و Klarna';
  readonly isGlobalDefault = false;
  readonly supportedCountries = ['DE', 'FR', 'NL', 'ES', 'IT', 'AT', 'BE'] as const;
  readonly methods: readonly PaymentMethodDescriptor[] = [
    {
      id: 'sepa_debit',
      gatewayId: 'eu_sepa',
      labelEn: 'SEPA Direct Debit',
      labelAr: 'الخصم المباشر الأوروبي (SEPA)',
      type: 'bank_transfer',
      global: false,
    },
    {
      id: 'klarna',
      gatewayId: 'eu_sepa',
      labelEn: 'Klarna Pay',
      labelAr: 'كلارنا (Klarna)',
      type: 'local_wallet',
      global: false,
    },
  ];
}

/**
 * Egypt local payment adapter (auto-attached ONLY when countryCode === 'EG').
 */
export class EgyptLocalPaymentAdapter extends InMemoryAdapterBase {
  readonly id = 'eg_local';
  readonly displayNameEn = 'Egypt Local Payments (InstaPay / Fawry / Meeza)';
  readonly displayNameAr = 'مدفوعات مصر المحلية (إنستاباي / فوري / فودافون كاش / ميزة)';
  readonly isGlobalDefault = false;
  readonly supportedCountries = ['EG'] as const;
  readonly methods: readonly PaymentMethodDescriptor[] = [
    {
      id: 'instapay',
      gatewayId: 'eg_local',
      labelEn: 'InstaPay Egypt',
      labelAr: 'إنستاباي (InstaPay)',
      type: 'bank_transfer',
      global: false,
    },
    {
      id: 'vodafone_cash',
      gatewayId: 'eg_local',
      labelEn: 'Vodafone Cash / Fawry',
      labelAr: 'فودافون كاش / فوري',
      type: 'local_wallet',
      global: false,
    },
  ];
}

export class PaymentGatewayRegistry {
  private readonly adapters: PaymentGatewayAdapter[] = [];
  private readonly defaultAdapter: PaymentGatewayAdapter;

  constructor(adapters?: PaymentGatewayAdapter[]) {
    const initial = adapters ?? [
      new StripeGlobalAdapter(),
      new GccLocalPaymentAdapter(),
      new EuropeSepaAdapter(),
      new EgyptLocalPaymentAdapter(),
    ];
    for (const adapter of initial) {
      this.adapters.push(adapter);
    }
    this.defaultAdapter =
      this.adapters.find((a) => a.isGlobalDefault) ?? this.adapters[0];
  }

  register(adapter: PaymentGatewayAdapter): void {
    this.adapters.push(adapter);
  }

  getAvailableGateways(countryCode: string, currency = 'USD'): PaymentGatewayAdapter[] {
    const code = (countryCode || 'GLOBAL').trim().toUpperCase();
    const cur = (currency || 'USD').trim().toUpperCase();
    return this.adapters.filter((a) => a.supports(code, cur));
  }

  getAvailableMethods(countryCode: string, currency = 'USD'): PaymentMethodDescriptor[] {
    const gateways = this.getAvailableGateways(countryCode, currency);
    return gateways.flatMap((g) => g.methods);
  }

  resolveAdapter(
    gatewayId: string | undefined,
    countryCode: string,
    currency: string
  ): PaymentGatewayAdapter {
    if (gatewayId) {
      const requested = this.adapters.find(
        (a) => a.id === gatewayId && a.supports(countryCode, currency)
      );
      if (requested) return requested;
    }
    return this.defaultAdapter;
  }

  async confirmByIntentId(intentId: string): Promise<PaymentIntentRecord | null> {
    for (const adapter of this.adapters) {
      const result = await adapter.confirmIntent(intentId);
      if (result) return result;
    }
    return null;
  }
}

export function createPaymentGatewayHub(app: express.Express): PaymentGatewayRegistry {
  const registry = new PaymentGatewayRegistry();

  app.get('/api/payments/methods', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const countryCode = String(req.query.countryCode || 'GLOBAL').trim().toUpperCase();
    const currency = String(req.query.currency || 'USD').trim().toUpperCase();
    const gateways = registry.getAvailableGateways(countryCode, currency).map((g) => ({
      id: g.id,
      displayNameEn: g.displayNameEn,
      displayNameAr: g.displayNameAr,
      isGlobalDefault: g.isGlobalDefault,
      methods: g.methods,
    }));
    res.json({
      countryCode,
      currency,
      defaultGateway: 'stripe',
      gateways,
      methods: registry.getAvailableMethods(countryCode, currency),
    });
  });

  app.post('/api/payments/intent', async (req, res) => {
    const body = (req.body ?? {}) as {
      rideId?: unknown;
      amount?: unknown;
      currency?: unknown;
      countryCode?: unknown;
      gatewayId?: unknown;
      methodId?: unknown;
    };
    const rideId = typeof body.rideId === 'string' ? body.rideId.trim() : '';
    const amount = Number(body.amount);
    const currency =
      typeof body.currency === 'string' && /^[A-Z]{3}$/.test(body.currency.trim().toUpperCase())
        ? body.currency.trim().toUpperCase()
        : 'USD';
    const countryCode =
      typeof body.countryCode === 'string' && body.countryCode.trim()
        ? body.countryCode.trim().toUpperCase()
        : 'GLOBAL';
    const methodId =
      typeof body.methodId === 'string' && body.methodId.trim()
        ? body.methodId.trim()
        : 'stripe_card';

    if (!rideId || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Valid rideId and positive amount are required.' });
      return;
    }

    const adapter = registry.resolveAdapter(
      typeof body.gatewayId === 'string' ? body.gatewayId : undefined,
      countryCode,
      currency
    );

    const intent = await adapter.createIntent({
      rideId,
      amount,
      currency,
      countryCode,
      methodId,
    });
    res.status(201).json({ intent });
  });

  app.post('/api/payments/confirm', async (req, res) => {
    const intentId =
      typeof (req.body as { intentId?: unknown })?.intentId === 'string'
        ? String((req.body as { intentId?: string }).intentId).trim()
        : '';
    if (!intentId) {
      res.status(400).json({ error: 'intentId is required.' });
      return;
    }
    const confirmed = await registry.confirmByIntentId(intentId);
    if (!confirmed) {
      res.status(404).json({ error: 'Payment intent not found.' });
      return;
    }
    res.json({ intent: confirmed });
  });

  return registry;
}
