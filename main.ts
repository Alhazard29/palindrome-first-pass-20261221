// Longest palindromic substring length, one answer per input line.
//
// The grader places a single case file at /input/<id>.in and expects the
// answers at /output/<id>.out (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR may
// point elsewhere). Input lines are printable ASCII ending in LF; every
// character counts exactly as written (case, spaces and punctuation
// included), an empty line answers 0, and nothing after the final LF is
// a line.
//
// Manacher's algorithm over the raw bytes of each line, in its odd/even
// radii form (d1/d2), so no sentinel characters are needed and lines may
// freely contain ^, # or $. Linear time per line.

import {
  chmodSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// Radii scratch space, grown to the longest line seen and reused for
// every line after it: a case may hold 20,000 short lines, and two
// fresh arrays per line would be pure allocation churn.
let scratch1 = new Int32Array(0);
let scratch2 = new Int32Array(0);

// Length of the longest palindromic substring of buf[start..end).
function longestPalindrome(buf: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n <= 1) return n;
  let best = 1;
  if (scratch1.length < n) {
    scratch1 = new Int32Array(n);
    scratch2 = new Int32Array(n);
  }

  // Odd radii: d1[i] = radius count of the palindrome centred at i,
  // so its length is 2 * d1[i] - 1.
  const d1 = scratch1;
  let l = 0;
  let r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 1 : Math.min(d1[l + r - i], r - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      buf[start + i - k] === buf[start + i + k]
    ) {
      k++;
    }
    d1[i] = k;
    const len = 2 * k - 1;
    if (len > best) {
      best = len;
      if (best === n) return best;
    }
    if (i + k - 1 > r) {
      l = i - k + 1;
      r = i + k - 1;
    }
  }

  // The longest even palindrome in an n-character line is n when n is
  // even and n - 1 when n is odd; if the odd pass already reached
  // that, the even pass cannot beat it.
  if (best >= (n % 2 === 0 ? n : n - 1)) return best;

  // Even radii: d2[i] = radius of the palindrome centred between
  // i - 1 and i, so its length is 2 * d2[i].
  const d2 = scratch2;
  l = 0;
  r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 0 : Math.min(d2[l + r - i + 1], r - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      buf[start + i - k - 1] === buf[start + i + k]
    ) {
      k++;
    }
    d2[i] = k;
    const len = 2 * k;
    if (len > best) {
      best = len;
      if (best === n) return best;
    }
    if (i + k - 1 > r) {
      l = i - k;
      r = i + k - 1;
    }
  }

  return best;
}

function answersFor(data: Buffer): string {
  const out: string[] = [];
  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 10) {
      // LF ends a line; the bytes before it are the line, exactly as-is.
      out.push(String(longestPalindrome(data, lineStart, i)));
      lineStart = i + 1;
    }
  }
  if (lineStart < data.length) {
    // A final line without its LF (the brief promises one, but answer
    // the line rather than dropping it). When the file ends with LF,
    // lineStart === data.length and there is no extra line.
    out.push(String(longestPalindrome(data, lineStart, data.length)));
  }
  return out.length === 0 ? "" : out.join("\n") + "\n";
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });

const names = readdirSync(inputDir)
  .filter((name) => name.endsWith(".in"))
  .sort();

for (const name of names) {
  const data = readFileSync(join(inputDir, name));
  const outName = name.slice(0, -".in".length) + ".out";
  const outPath = join(outputDir, outName);
  writeFileSync(outPath, answersFor(data));
  // The grader reads the answers as a different user, and the mode
  // above would still be masked by the process umask, so set the
  // file's mode explicitly. (The output directory itself is the
  // grader's mount point and is never chmodded.)
  chmodSync(outPath, 0o644);
}
