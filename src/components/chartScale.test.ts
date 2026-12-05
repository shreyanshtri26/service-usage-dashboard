import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { niceAxisMax } from './chartScale.js';

describe('niceAxisMax', () => {
  it('rounds the chart ceiling above the largest observed value', () => {
    assert.equal(niceAxisMax([1389, 1042, null]), 1500);
  });

  it('supports future values above the previous fixed 1400 ms ceiling', () => {
    assert.equal(niceAxisMax([2400, null]), 2500);
  });

  it('returns a non-zero range when no latency has been observed', () => {
    assert.equal(niceAxisMax([null]), 1);
  });
});
