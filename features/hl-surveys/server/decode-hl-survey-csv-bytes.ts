/**
 * Decode HL survey CSV bytes from common Japanese Excel exports:
 * UTF-8 (with or without BOM), UTF-16 LE/BE BOM, or Shift_JIS (CP932-style).
 */

function decodeShiftJis(buf: Buffer): string {
  return new TextDecoder("shift_jis", { fatal: false }).decode(buf);
}

function replacementCharRate(sample: string): number {
  if (sample.length === 0) {
    return 0;
  }
  let n = 0;
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === "\uFFFD") {
      n += 1;
    }
  }
  return n / sample.length;
}

export function decodeHlSurveyCsvBytes(buf: Buffer): string {
  if (buf.length === 0) {
    return "";
  }

  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return new TextDecoder("utf-8").decode(buf.subarray(3));
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(buf.subarray(2));
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(buf.subarray(2));
  }

  try {
    const utf8 = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    const sampleLen = Math.min(utf8.length, 48_000);
    const utf8Sample = utf8.slice(0, sampleLen);
    const utf8Bad = replacementCharRate(utf8Sample);
    if (utf8Bad > 0.003) {
      const sj = decodeShiftJis(buf);
      const sjSample = sj.slice(0, sampleLen);
      if (replacementCharRate(sjSample) + 0.0001 < utf8Bad) {
        return sj;
      }
    }
    return utf8;
  } catch {
    return decodeShiftJis(buf);
  }
}
