import { randomInt } from 'crypto';

// Sem caracteres ambíguos (0/O, 1/I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GROUPS = 4;
const GROUP_SIZE = 5;

export function generateLicenseKey(): string {
  return Array.from({ length: GROUPS }, () =>
    Array.from({ length: GROUP_SIZE }, () => ALPHABET[randomInt(ALPHABET.length)]).join(''),
  ).join('-');
}
