export type UsBank = {
  accountName: string;
  accountNumber: string;
  routingNumber: string;
  bankName: string;
  accountType?: string;
  bankAddress?: string;
};

export type PaymentDetails = {
  payoneerEmail?: string;
  usBank?: UsBank;
  bank?: { name: string; accountTitle: string; iban: string; swift?: string };
};

export type PaymentMethod = { title: string; lines: string[] };

type Env = Record<string, string | undefined>;

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function optional<K extends string>(key: K, value: string | undefined): Partial<Record<K, string>> {
  return value ? ({ [key]: value } as Record<K, string>) : {};
}

function usBankFromEnv(env: Env): UsBank | undefined {
  const accountName = clean(env.INVOICE_US_ACCOUNT_NAME);
  const accountNumber = clean(env.INVOICE_US_ACCOUNT_NUMBER);
  const routingNumber = clean(env.INVOICE_US_ROUTING_NUMBER);
  const bankName = clean(env.INVOICE_US_BANK_NAME);
  if (!accountName || !accountNumber || !routingNumber || !bankName) return undefined;
  return {
    accountName,
    accountNumber,
    routingNumber,
    bankName,
    ...optional("accountType", clean(env.INVOICE_US_ACCOUNT_TYPE)),
    ...optional("bankAddress", clean(env.INVOICE_US_BANK_ADDRESS)),
  };
}

function localBankFromEnv(env: Env): PaymentDetails["bank"] {
  const [name, accountTitle, iban] = [env.INVOICE_BANK_NAME, env.INVOICE_BANK_ACCOUNT_TITLE, env.INVOICE_BANK_IBAN].map(
    clean,
  );
  if (!name || !accountTitle || !iban) return undefined;
  return { name, accountTitle, iban, ...optional("swift", clean(env.INVOICE_BANK_SWIFT)) };
}

export function paymentFromEnv(env: Env): PaymentDetails | null {
  const payoneerEmail = clean(env.INVOICE_PAYONEER_EMAIL);
  const usBank = usBankFromEnv(env);
  const bank = localBankFromEnv(env);
  if (!payoneerEmail && !usBank && !bank) return null;
  return { ...(payoneerEmail ? { payoneerEmail } : {}), ...(usBank ? { usBank } : {}), ...(bank ? { bank } : {}) };
}

export function paymentMethods(payment: PaymentDetails): PaymentMethod[] {
  const methods: PaymentMethod[] = [];
  if (payment.payoneerEmail) methods.push({ title: "Payoneer", lines: [`Send to: ${payment.payoneerEmail}`] });
  if (payment.usBank) {
    const u = payment.usBank;
    methods.push({
      title: "US bank transfer (ACH, USD)",
      lines: [
        `Account name: ${u.accountName}`,
        `Account number: ${u.accountNumber}`,
        `Routing number (ACH): ${u.routingNumber}`,
        ...(u.accountType ? [`Account type: ${u.accountType}`] : []),
        `Bank: ${[u.bankName, u.bankAddress].filter(Boolean).join(", ")}`,
      ],
    });
  }
  if (payment.bank) {
    const b = payment.bank;
    methods.push({
      title: "Bank transfer in Pakistan (PKR)",
      lines: [
        `Bank: ${b.name}`,
        `Account title: ${b.accountTitle}`,
        `IBAN: ${b.iban}`,
        ...(b.swift ? [`SWIFT: ${b.swift}`] : []),
      ],
    });
  }
  return methods;
}
