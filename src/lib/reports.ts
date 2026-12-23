export const REASONS = {
  impersonation: 'Pretends to be someone else',
  spam: 'Spam or a scam',
  harassment: 'Harassment or hate',
  illegal: 'Illegal content',
  sexual: 'Sexual content',
  malware: 'Harmful links or files',
  other: 'Something else',
} as const;
export type Reason = keyof typeof REASONS;
