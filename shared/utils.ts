import { format,formatDistanceToNowStrict } from "date-fns"
const BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SECRET = BigInt(3972841); //Must be a number

function toBase62(num: bigint): string {
  if (num === BigInt(0)) return "0";
  let str = "";
  const base = BigInt(62);
  while (num > 0) {
    const digit = Number(num % base);
    str = BASE62[digit] + str;
    num = num / base;
  }
  return str;
}

function fromBase62(str: string): bigint {
  return str.split("").reduce((acc, char) => acc * BigInt(62) + BigInt(BASE62.indexOf(char)), BigInt(0));
}

// Encode string to bigint
function stringToBigInt(str: string): bigint {
  const bytes = new TextEncoder().encode(str);
  let hex = "";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return BigInt("0x" + hex);
}

// Decode bigint to string
function bigIntToString(bi: bigint): string {
  let hex = bi.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

// Main encode
export function encode(input: number | string): string {
  if (typeof input === "number" || typeof input === "bigint") {
    const big = BigInt(input);
    const obfuscated = big ^ SECRET;
    return "n" + toBase62(obfuscated);
  } else if (typeof input === "string") {
    const strBigInt = stringToBigInt(input);
    const obfuscated = strBigInt ^ SECRET;
    return "s" + toBase62(obfuscated);
  }
  throw new Error("Unsupported input type");
}

// Main decode
export function decode(encoded: string): string | number | bigint {
  const type = encoded[0];
  const base62 = encoded.slice(1);
  const obfuscated = fromBase62(base62);
  const raw = obfuscated ^ SECRET;

  if (type === "n") {
    // Try to convert to number if it's safe
    return raw <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(raw) : raw;
  } else if (type === "s") {
    return bigIntToString(raw);
  } else {
    throw new Error("Invalid encoded string format");
  }
}

export const fancyDateFormat = (d?: Date|string) => {
  if(!d) return null;
  const date = typeof d === 'string' ? new Date(d) : d;
  return format(date, "do MMMM, EEEE"); // e.g., 20th June, Friday
};

 
export function getRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const oneDay = 24 * 60 * 60 * 1000;

  if (diff < oneDay) {
    return formatDistanceToNowStrict(d, { addSuffix: true }); // "2h ago"
  } else if (diff < oneDay * 2) {
    return 'yesterday';
  } else if (diff < oneDay * 7) {
    return formatDistanceToNowStrict(d, { addSuffix: true }); // "3 days ago"
  } else {
    return format(d, 'MMM d, yyyy'); // e.g., "Jun 15, 2025"
  }
}
