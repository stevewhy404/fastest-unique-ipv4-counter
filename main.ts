// Fastest Unique IPv4 Counter
// Reads the single list in the input directory (one canonical dotted-decimal
// IPv4 address per line, empty lines ignored) and writes how many distinct
// addresses it holds to the matching file in the output directory.
//
// Because every address is written in exactly one canonical form, an address
// is its four octets; packing them into one unsigned 32-bit number is a
// lossless key, so distinct addresses are distinct numbers and equal
// addresses are equal numbers. The file is scanned once, byte by byte.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const name = readdirSync(inputDir).find((entry) => entry.endsWith('.in'));
if (!name) throw new Error('no input file');

const data = readFileSync(join(inputDir, name));

// Distinct packed addresses live in a small open-addressing hash table of
// our own: a Uint32Array of keys plus a byte per slot saying whether the
// slot is taken (0.0.0.0 packs to 0, so the key alone cannot mark empty).
// Probing compares the full 32-bit key, so no two addresses ever merge.
// The table is sized from the file length; the rules cap a test at 120,000
// distinct addresses, and 262,144 slots keep the load under one half.
let capacity = 1024;
while (capacity < 262144 && capacity * 10 < data.length) capacity *= 2;
let mask = capacity - 1;
let shift = 32 - Math.log2(capacity);
let table = new Uint32Array(capacity);
let taken = new Uint8Array(capacity);
let count = 0;

function insert(value) {
  let index = Math.imul(value, 2654435761) >>> shift;
  while (taken[index] && table[index] !== value) index = (index + 1) & mask;
  if (taken[index]) return;
  taken[index] = 1;
  table[index] = value;
  count++;
  // Safety net beyond the stated caps: grow rather than ever fill up.
  if (count * 4 > capacity * 3) {
    const oldTable = table;
    const oldTaken = taken;
    capacity *= 2;
    mask = capacity - 1;
    shift = 32 - Math.log2(capacity);
    table = new Uint32Array(capacity);
    taken = new Uint8Array(capacity);
    for (let i = 0; i < oldTable.length; i++) {
      if (!oldTaken[i]) continue;
      const v = oldTable[i];
      let j = Math.imul(v, 2654435761) >>> shift;
      while (taken[j]) j = (j + 1) & mask;
      taken[j] = 1;
      table[j] = v;
    }
  }
}

let ip = 0; // octets packed so far, shifted in at each dot
let octet = 0; // value of the octet being read
let inAddress = false; // current line holds at least one digit or dot

for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === 10) {
    // LF: end of a line. An empty line has inAddress false and is skipped.
    if (inAddress) {
      insert(((ip << 8) | octet) >>> 0);
      ip = 0;
      octet = 0;
      inAddress = false;
    }
  } else if (b === 46) {
    // Dot: shift the finished octet into the packed address.
    ip = ((ip << 8) | octet) >>> 0;
    octet = 0;
    inAddress = true;
  } else {
    octet = octet * 10 + (b - 48);
    inAddress = true;
  }
}
// The last line may have no LF after it.
if (inAddress) insert(((ip << 8) | octet) >>> 0);

writeFileSync(join(outputDir, name.replace(/\.in$/, '.out')), count + '\n');
