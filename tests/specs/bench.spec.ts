import { describe, expect, it } from 'vitest';

import { flagOf, formatInterval, intervalOf, spreadOf } from '../../bench/compare.js';

/** Eleven samples, as a run takes, one apart from `from` on. */
const samples = (from: number, step = 1) => Array.from({ length: 11 }, (_, index) => from + index * step);

/** Eleven samples of one value, but for the first `strays`. */
const flat = (value: number, ...strays: number[]) => [...strays, ...Array<number>(11 - strays.length).fill(value)];

describe('the benchmark comparison', () => {
  it('fails a count that grew by one', () => {
    expect(flagOf('count', [100], [101])).toBe('grew, fails');
    expect(flagOf('count', [100], [100])).toBe('');
    expect(flagOf('count', [100], [99])).toBe('shrank');
    expect(flagOf('count', [0], [1])).toBe('grew, fails');
  });

  it('flags a size that grew by one byte for review', () => {
    expect(flagOf('size', [100], [101])).toBe('grew, review');
    expect(flagOf('size', [100], [100])).toBe('');
    expect(flagOf('size', [100], [99])).toBe('shrank');
  });

  it('leaves the fastest and the slowest quarter of the samples out of a spread', () => {
    expect(spreadOf([5])).toEqual([5, 5]);
    expect(spreadOf([9, 1, 5])).toEqual([1, 9]);
    expect(spreadOf([100, 3, 2, 4, 1])).toEqual([2, 4]);
    expect(spreadOf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).toEqual([3, 9]);
  });

  it('reads the interval of a change at the ranks of the exact distribution', () => {
    // The published critical values of the Mann-Whitney test at a two-sided
    // 0.01 are 0, 2, 11 and 21 for these counts of samples; the interval ends
    // one difference further in.
    const ends = (count: number, masters = count, confidence?: number) => {
      const head = Array.from({ length: count }, (_, index) => index * masters);
      const master = Array.from({ length: masters }, (_, index) => -index);

      // Every difference from 0 to count * masters - 1 occurs once, so each
      // end reads as its own rank.
      return intervalOf('heap', master, head, confidence);
    };

    expect(ends(4)).toBeUndefined();
    expect(ends(5)).toEqual([0, 24]);
    expect(ends(6)).toEqual([2, 33]);
    expect(ends(9)).toEqual([11, 69]);
    expect(ends(11)).toEqual([21, 99]);
    // A side that stopped early: one order in C(12, 3) = 220 puts all of it
    // first, one in C(11, 3) = 165 is too many.
    expect(ends(9, 3)).toEqual([0, 26]);
    expect(ends(8, 3)).toBeUndefined();
    // At a two-sided 0.001 the critical value for 11 samples is 12, and 5
    // samples a side are too few.
    expect(ends(11, 11, 99.9)).toEqual([12, 108]);
    expect(ends(5, 5, 99.9)).toBeUndefined();
  });

  it('reads the interval of a time as a share, and of the heap in bytes', () => {
    expect(intervalOf('time', Array<number>(11).fill(200), Array<number>(11).fill(210))).toEqual([0.05, 0.05]);
    expect(intervalOf('heap', Array<number>(11).fill(0), Array<number>(11).fill(16))).toEqual([16, 16]);
  });

  it('shows an interval with its signs, and one of a single figure once', () => {
    expect(formatInterval('time', 'ms', [-0.012, 0.0345])).toBe('-1.2% to +3.5%');
    expect(formatInterval('heap', 'B', [-1.25, 1024])).toBe('-1.3 B to +1,024 B');
    expect(formatInterval('heap', 'B', [16, 16])).toBe('+16 B');
  });

  it('shows no end that lies beside zero as zero', () => {
    expect(formatInterval('time', 'ms', [-0.00026, 0.0001])).toBe('-0.03% to +0.01%');
    expect(formatInterval('heap', 'B', [0.012, 1])).toBe('+0.01 B to +1 B');
    expect(formatInterval('time', 'ms', [0, 0])).toBe('0.0%');
    expect(formatInterval('heap', 'B', [0, 0])).toBe('0 B');
  });

  it('flags a time whose whole interval lies on one side of zero', () => {
    expect(flagOf('time', samples(100), samples(108, 0.5))).toBe('slower, review');
    expect(flagOf('time', samples(120), samples(100))).toBe('faster');
  });

  it('asks for no review of a time that is slower by less than the threshold', () => {
    expect(flagOf('time', samples(100, 0.1), samples(104, 0.1))).toBe('slower');
    expect(flagOf('time', samples(104, 0.1), samples(100, 0.1))).toBe('faster');
    expect(flagOf('time', flat(100), flat(104))).toBe('slower');
    expect(flagOf('time', flat(100), flat(105))).toBe('slower, review');
  });

  it('fails a time that is surely slower by more than 10%', () => {
    expect(flagOf('time', samples(100), samples(120))).toBe('slower, fails');
    expect(flagOf('time', flat(1000), flat(1101))).toBe('slower, fails');
    expect(flagOf('time', flat(1000), flat(1100))).toBe('slower, review');
    // However far a time falls, it fails nothing.
    expect(flagOf('time', flat(1000), flat(100))).toBe('faster');
    expect(flagOf('heap', flat(1000), flat(2000))).toBe('grew, review');
  });

  it('leaves a time past 10% to review while its interval at 99.9% holds zero', () => {
    const [master, head] = [samples(100, 4), samples(124, 4)];

    expect(intervalOf('time', master, head)![0]).toBeGreaterThan(0);
    expect(intervalOf('time', master, head, 99.9)![0]).toBeLessThanOrEqual(0);
    expect(flagOf('time', master, head)).toBe('slower, review');
    expect(flagOf('time', master, samples(132, 4))).toBe('slower, fails');
  });

  it('reads a time whose median moved by less than 3% as noise, however sure the change', () => {
    expect(intervalOf('time', flat(100), flat(102))).toEqual([0.02, 0.02]);
    expect(flagOf('time', flat(100), flat(102))).toBe('within noise');
    expect(flagOf('time', flat(100), flat(98))).toBe('within noise');
    expect(flagOf('time', flat(1000), flat(1029))).toBe('within noise');
    expect(flagOf('time', flat(1000), flat(971))).toBe('within noise');
    expect(flagOf('time', flat(100), flat(103))).toBe('slower');
    expect(flagOf('time', flat(100), flat(97))).toBe('faster');
  });

  it('holds the median to the limits, not an end of the interval', () => {
    // The intervals: +1.9% to +6%, +0.5% to +4.5% and +3.8% to +8%.
    expect(flagOf('time', samples(100, 0.5), samples(104, 0.5))).toBe('slower');
    expect(flagOf('time', samples(104, 0.5), samples(100, 0.5))).toBe('faster');
    expect(flagOf('time', samples(100, 0.5), samples(102.5, 0.5))).toBe('within noise');
    expect(flagOf('time', samples(102.5, 0.5), samples(100, 0.5))).toBe('within noise');
    expect(flagOf('time', samples(100, 0.5), samples(106, 0.5))).toBe('slower, review');
  });

  it('reads an interval that ends at zero as noise', () => {
    expect(intervalOf('time', flat(100), flat(110, 100, 100))).toEqual([0, 0.1]);
    expect(flagOf('time', flat(100), flat(110, 100, 100))).toBe('within noise');
    expect(flagOf('time', flat(100), flat(90, 100, 100))).toBe('within noise');
    expect(flagOf('heap', flat(100), flat(110, 100, 100))).toBe('within noise');
    expect(flagOf('heap', flat(100), flat(90, 100, 100))).toBe('within noise');
  });

  it('reads a time as noise, slower or faster, while its interval holds zero', () => {
    expect(flagOf('time', samples(100), samples(103))).toBe('within noise');
    expect(flagOf('time', samples(103), samples(100))).toBe('within noise');
    // The median alone moves by 20%.
    expect(flagOf('time', samples(100, 10), samples(130, 10))).toBe('within noise');
    expect(flagOf('time', samples(130, 10), samples(100, 10))).toBe('within noise');
    expect(flagOf('time', samples(100), samples(100))).toBe('within noise');
  });

  it('lets no stray sample hide a change or make one', () => {
    expect(flagOf('time', [...samples(100).slice(1), 900], samples(120))).toBe('slower, fails');
    expect(flagOf('time', samples(120), [...samples(100).slice(1), 900])).toBe('faster');
    expect(flagOf('time', samples(100), [...samples(100).slice(1), 900])).toBe('within noise');
    expect(flagOf('time', [...samples(100).slice(1), 900], samples(100))).toBe('within noise');
  });

  it('claims nothing of a time or the heap from too few samples', () => {
    // Five samples a side tell a change at 99%, never at 99.9%.
    expect(flagOf('time', [100], [200])).toBe('too few samples');
    expect(flagOf('time', [100, 101, 102, 103], [200, 201, 202, 203])).toBe('too few samples');
    expect(flagOf('time', [100, 101, 102, 103, 104], [200, 201, 202, 203, 204])).toBe('slower, review');
    expect(flagOf('heap', [0], [16])).toBe('too few samples');
  });

  it('flags the heap once its whole interval lies on one side of zero, however small its share', () => {
    expect(flagOf('heap', samples(21342, 0.1), samples(21358, 0.1))).toBe('grew, review');
    expect(flagOf('heap', samples(21358, 0.1), samples(21342, 0.1))).toBe('shrank');
    expect(flagOf('heap', [...Array<number>(10).fill(-288), -3216], Array<number>(11).fill(816))).toBe('grew, review');
  });

  it('reads the heap as noise while its interval holds zero or stays under the floor', () => {
    expect(flagOf('heap', samples(100, 4), samples(106, 4))).toBe('within noise');
    expect(flagOf('heap', samples(0, 0.01), samples(1, 0.01), 2)).toBe('within noise');
    expect(flagOf('heap', samples(1, 0.01), samples(0, 0.01), 2)).toBe('within noise');
    expect(flagOf('heap', samples(0, 0.01), samples(8, 0.01), 2)).toBe('grew, review');
    expect(flagOf('heap', samples(8, 0.01), samples(0, 0.01), 2)).toBe('shrank');
    expect(flagOf('heap', flat(0), flat(2), 2)).toBe('grew, review');
    expect(flagOf('heap', flat(2), flat(0), 2)).toBe('shrank');
    expect(flagOf('heap', flat(0), flat(0))).toBe('within noise');
  });
});
