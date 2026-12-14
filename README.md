# Fastest Unique IPv4 Counter

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-unique-ipv4-counter-ce355077.svg)](https://make.fun/bounty/u-bryanphan-fastest-unique-ipv4-counter-ce355077)
[![rank](https://make.fun/badge/u-bryanphan-fastest-unique-ipv4-counter-ce355077/stevewhy404/fastest-unique-ipv4-counter/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-unique-ipv4-counter-ce355077)
[![reward](https://make.fun/badge/u-bryanphan-fastest-unique-ipv4-counter-ce355077/stevewhy404/fastest-unique-ipv4-counter/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-unique-ipv4-counter-ce355077)

Entry for the [Fastest Unique IPv4 Counter](https://make.fun/bounty/u-bryanphan-fastest-unique-ipv4-counter-ce355077) bounty on make.fun.

`main.ts` (Node.js 22, standard library only) reads the list from the input
directory — one canonical dotted-decimal IPv4 address per line, empty lines
ignored — and writes the number of distinct addresses, followed by a line
feed, to the matching file in the output directory.

## Approach

Every address is written in exactly one canonical form, so an address is
its four octets. The program scans the file once, byte by byte, packing
each address into a single unsigned 32-bit number — a lossless key, so
equal addresses pack to equal numbers and distinct addresses never merge,
including pairs like `1.2.34.5` and `12.3.4.5` that share their digits.

Distinct keys are kept in a small open-addressing hash table of our own (a
`Uint32Array` of keys plus one taken-byte per slot, since `0.0.0.0` packs
to 0), sized from the file length so the load stays under one half at the
stated cap of 120,000 distinct addresses. Probing compares the full
32-bit key. Empty lines are skipped, a final line without a line feed
still counts, and the whole file is always read.

Verified byte-for-byte against all four public examples (answers 3, 9, 0
and 49450) and against a brute-force count on randomized lists with empty
lines, repeated edge addresses and missing trailing line feeds.
