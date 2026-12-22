// How a row of this tree reads against the same row of its base, apart from
// the run so a suite can pin it. Every repository of the family holds this
// file byte for byte, and `base` holds the original with its tests: change it
// there, then copy it. Node runs it as it is, by stripping its types.

/**
 * What a row measures, which decides how a difference is read:
 * - `count`: calls, checker instantiations and the like. The same on every
 *   run, so any growth fails the job.
 * - `size`: bytes. The same on every run, but nearly every change of the code
 *   grows one, so a growth is flagged for review.
 * - `time`: varies from run to run, so a difference counts only once the whole
 *   interval of the change lies on one side of zero and the median moved by
 *   `NOTICEABLE` or more. A rise of `THRESHOLD` or more is flagged for review,
 *   and one past `FAILING`, sure at `FAILING_CONFIDENCE`, fails the job.
 * - `heap`: bytes a process retains, which vary by a few from run to run: read
 *   by its interval alone, in bytes, since a reading can sit at zero, where a
 *   share means nothing.
 */
export type Kind = 'count' | 'size' | 'time' | 'heap';

export type Flag = '' | 'grew, fails' | 'grew, review' | 'shrank' | 'slower, fails' | 'slower, review' | 'slower' | 'faster' | 'within noise' | 'too few samples';

/** The share of master's median from which a slower time is flagged for review. */
export const THRESHOLD = 0.05;

/** The share of master's median past which a slower time fails the job. */
export const FAILING = 0.1;

/**
 * The share of master's median a time has to move by, either way, to read as
 * changed at all: below it, a change is too small to act on, however sure.
 */
export const NOTICEABLE = 0.03;

/**
 * How sure an interval is, in percent. A table holds dozens of rows, and at
 * 95% one in twenty that did not change would read as changed.
 */
export const CONFIDENCE = 99;

/**
 * How sure a slower time has to be to fail the job, in percent. At
 * `CONFIDENCE`, a table of dozens of noisy rows would fail about one run in
 * ten that changed nothing.
 */
export const FAILING_CONFIDENCE = 99.9;

const sorted = (values: number[]) => [...values].sort((a, b) => a - b);

export const median = (values: number[]) => {
  const ordered = sorted(values);
  const middle = ordered.length >> 1;

  return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
};

/**
 * The spread of the samples of a time or a heap reading: their range once a
 * quarter of them, rounded down, is dropped at each end, where a process that
 * shared the machine with a busy neighbour lands.
 */
export const spreadOf = (values: number[]): [number, number] => {
  const ordered = sorted(values);
  const dropped = ordered.length >> 2;

  return [ordered[dropped], ordered[ordered.length - 1 - dropped]];
};

/** The change from `from` to `to`, as a share of `from`. */
export const change = (from: number, to: number) => (from === 0 ? (to === 0 ? 0 : Infinity) : (to - from) / Math.abs(from));

/**
 * How many of the ordered differences between `n` and `m` samples lie outside
 * an interval of `confidence` at each end, plus one; 0 when there are too few
 * samples for one. It counts the orders the samples can come in, by how many
 * pairs of them have the second side ahead (the Mann-Whitney U), all equally
 * likely when nothing changed.
 */
const rankOf = (n: number, m: number, confidence: number) => {
  const orders = Array.from({ length: m + 1 }, () => [1, ...Array<number>(n * m).fill(0)]);

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      for (let pairs = i; pairs <= n * m; pairs++) orders[j][pairs] += orders[j - 1][pairs - i];
    }
  }

  const total = orders[m].reduce((sum, count) => sum + count, 0);
  let rank = 0;

  for (let tail = orders[m][0]; 2 * tail / total <= 1 - confidence / 100; tail += orders[m][rank]) rank++;

  return rank;
};

/**
 * The interval the change of a time, as a share, or of a heap reading, in its
 * unit, lies in at `confidence`: the Hodges-Lehmann interval, read off the
 * differences between every sample of one side and every sample of the other,
 * so it assumes no distribution, and from 9 samples a side one stray sample
 * cannot move it far. `undefined` where even the order that sets the sides
 * furthest apart is too likely by chance, as with 4 samples a side.
 */
export const intervalOf = (kind: Kind, master: number[], head: number[], confidence = CONFIDENCE): [number, number] | undefined => {
  const rank = rankOf(master.length, head.length, confidence);

  if (!rank) return undefined;

  const differences = sorted(master.flatMap((from) => head.map((to) => (kind === 'time' ? change(from, to) : to - from))));

  return [differences[rank - 1], differences[differences.length - rank]];
};

/**
 * How a row reads, from the samples of both sides. `floor` is how far beyond
 * zero, in its unit, the interval of a heap reading has to lie to count.
 */
export const flagOf = (kind: Kind, master: number[], head: number[], floor = 0): Flag => {
  const [from, to] = [median(master), median(head)];

  if (kind === 'count' || kind === 'size') {
    if (to > from) return kind === 'count' ? 'grew, fails' : 'grew, review';

    return to < from ? 'shrank' : '';
  }

  const interval = intervalOf(kind, master, head);

  if (!interval) return 'too few samples';

  const [low, high] = interval;

  if (kind === 'heap') return low > 0 && low >= floor ? 'grew, review' : high < 0 && high <= -floor ? 'shrank' : 'within noise';

  const share = change(from, to);

  if (low > 0 && share >= NOTICEABLE) {
    const surest = share > FAILING ? intervalOf(kind, master, head, FAILING_CONFIDENCE) : undefined;

    if (surest && surest[0] > 0) return 'slower, fails';

    return share >= THRESHOLD ? 'slower, review' : 'slower';
  }

  return high < 0 && share <= -NOTICEABLE ? 'faster' : 'within noise';
};

/**
 * An interval as the table shows it: a time's in percent, the heap's in its
 * unit. An end that would round to zero without being zero shows its first
 * digit, so the table never shows zero beside a flag.
 */
export const formatInterval = (kind: Kind, unit: string, [low, high]: [number, number]) => {
  const [from, to] = [low, high].map((bound) => {
    const shown = kind === 'time' ? 100 * bound : bound;
    const digits: Intl.NumberFormatOptions = shown !== 0 && Math.abs(shown) < 0.05
      ? { maximumSignificantDigits: 1 }
      : { minimumFractionDigits: kind === 'time' ? 1 : 0, maximumFractionDigits: 1 };
    const figure = shown.toLocaleString('en-US', { ...digits, signDisplay: 'exceptZero' });

    return kind === 'time' ? `${figure}%` : `${figure} ${unit}`;
  });

  return from === to ? from : `${from} to ${to}`;
};
