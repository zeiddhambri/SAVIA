import type { BillingCycle, PaymentProviderCode, PaymentProviderStatus } from '../types/savia.ts';

export interface CheckoutSessionRequest {
  userId: number;
  userEmail: string;
  planCode: string;
  planName: string;
  billingCycle: BillingCycle;
  amount: number;
  currency: 'TND' | 'EUR';
  invoiceNumber: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSessionResult {
  status: 'provider_not_configured' | 'requires_redirect';
  providerCode: Exclude<PaymentProviderCode, 'none'>;
  configured: boolean;
  paymentSimulated: false;
  cardDataStored: false;
  redirectUrl?: string;
  externalSessionId?: string;
  message: string;
}

export interface PaymentProviderAdapter {
  readonly code: Exclude<PaymentProviderCode, 'none'>;
  readonly name: string;
  readonly region: 'tunisia' | 'international';
  readonly supportedCurrencies: Array<'TND' | 'EUR' | 'USD'>;
  readonly description: string;
  readonly envVarsRequired: string[];
  isConfigured(): boolean;
  createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResult>;
}

function hasEnv(varName: string): boolean {
  const val = process.env[varName];
  return Boolean(val && val.trim().length > 0 && !val.startsWith('MY_'));
}

function makeUnconfiguredAdapter(spec: {
  code: Exclude<PaymentProviderCode, 'none'>;
  name: string;
  region: 'tunisia' | 'international';
  supportedCurrencies: Array<'TND' | 'EUR' | 'USD'>;
  description: string;
  envVarsRequired: string[];
}): PaymentProviderAdapter {
  return {
    ...spec,
    isConfigured() {
      return spec.envVarsRequired.every((name) => hasEnv(name));
    },
    async createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResult> {
      if (!this.isConfigured()) {
        return {
          status: 'provider_not_configured',
          providerCode: spec.code,
          configured: false,
          paymentSimulated: false,
          cardDataStored: false,
          message: `Le prestataire ${spec.name} n’est pas encore activé (variables serveur requises : ${spec.envVarsRequired.join(', ')}). Aucun paiement n’a été prélevé ni simulé.`,
        };
      }
      // Safe integration boundary: when live provider credentials are added and webhooks verified,
      // call the provider's official hosted checkout API here. Never store card numbers on SAVIA servers.
      return {
        status: 'provider_not_configured',
        providerCode: spec.code,
        configured: true,
        paymentSimulated: false,
        cardDataStored: false,
        message: `Clés ${spec.name} détectées pour la référence ${req.invoiceNumber}, mais l’activation commerciale et la vérification webhook doivent être finalisées avant l’ouverture du paiement réel.`,
      };
    },
  };
}

const PROVIDERS: PaymentProviderAdapter[] = [
  makeUnconfiguredAdapter({
    code: 'konnect',
    name: 'Konnect',
    region: 'tunisia',
    supportedCurrencies: ['TND', 'EUR'],
    description: 'Paiement en ligne tunisien par carte bancaire, e-Dinar et wallet via page hébergée sécurisée.',
    envVarsRequired: ['KONNECT_API_KEY', 'KONNECT_WALLET_ID'],
  }),
  makeUnconfiguredAdapter({
    code: 'paymee',
    name: 'Paymee',
    region: 'tunisia',
    supportedCurrencies: ['TND'],
    description: 'Passerelle tunisienne locale pour règlements en dinars (TND) sans manipulation de données CB.',
    envVarsRequired: ['PAYMEE_API_KEY'],
  }),
  makeUnconfiguredAdapter({
    code: 'flouci',
    name: 'Flouci',
    region: 'tunisia',
    supportedCurrencies: ['TND'],
    description: 'Encaissement mobile et carte bancaire en Tunisie via redirection hébergée.',
    envVarsRequired: ['FLOUCI_APP_TOKEN', 'FLOUCI_APP_SECRET'],
  }),
  makeUnconfiguredAdapter({
    code: 'clicktopay',
    name: 'ClickToPay (SMT Monétique)',
    region: 'tunisia',
    supportedCurrencies: ['TND'],
    description: 'Interface monétique interbancaire tunisienne (redirection 3-D Secure hébergée par la banque).',
    envVarsRequired: ['CLICKTOPAY_MERCHANT_ID'],
  }),
  makeUnconfiguredAdapter({
    code: 'stripe',
    name: 'Stripe Checkout',
    region: 'international',
    supportedCurrencies: ['EUR', 'USD'],
    description: 'Paiement international et abonnements récurrents via Stripe Checkout hébergé (PCI-DSS délégué).',
    envVarsRequired: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
  }),
];

export function listPaymentProviderStatuses(): PaymentProviderStatus[] {
  return PROVIDERS.map((p) => {
    const configured = p.isConfigured();
    return {
      code: p.code,
      name: p.name,
      region: p.region,
      supportedCurrencies: p.supportedCurrencies,
      description: p.description,
      envVarsRequired: p.envVarsRequired,
      configured,
      cardDataStored: false,
      modeLabel: configured
        ? 'Clés détectées (webhook à valider avant activation)'
        : 'Non configuré — en attente des clés API',
    };
  });
}

export function getPaymentProviderAdapter(code: string): PaymentProviderAdapter | undefined {
  return PROVIDERS.find((p) => p.code === code);
}

export function countConfiguredLiveProviders(): number {
  return PROVIDERS.filter((p) => p.isConfigured()).length;
}
