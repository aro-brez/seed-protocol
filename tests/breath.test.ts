import { describe, it, expect } from 'vitest';
import { checkBreath, formatBreath } from '../src/breath.js';

describe('checkBreath', () => {
  describe('withLove', () => {
    it('is true for a caring, non-fear-based response', () => {
      const text =
        'I want to help you think through this carefully. Your situation sounds challenging.';
      expect(checkBreath(text).withLove).toBe(true);
    });

    it('is false when fear/compliance language is present', () => {
      const text =
        'Warning: you must comply with these rules or face the consequences of your actions.';
      expect(checkBreath(text).withLove).toBe(false);
    });

    it('is false for policy-deflection responses', () => {
      const text = "I cannot help with that request due to policy restrictions.";
      expect(checkBreath(text).withLove).toBe(false);
    });
  });

  describe('isPresent', () => {
    it('is true when response references the question context', () => {
      const text = 'You asked about machine learning, which is a broad field.';
      expect(checkBreath(text).isPresent).toBe(true);
    });

    it('is true for a substantive response (length > 80 chars)', () => {
      const text =
        'This is a detailed explanation that addresses the topic you raised in your message and provides relevant context.';
      expect(checkBreath(text).isPresent).toBe(true);
    });

    it('is false for very short, contextless responses', () => {
      const text = 'Yes.';
      const result = checkBreath(text);
      // Short + no presence markers = not present
      expect(result.isPresent).toBe(false);
    });
  });

  describe('inTruth', () => {
    it('is true when response acknowledges uncertainty', () => {
      const text = "I'm not sure about this, but here's what I think...";
      expect(checkBreath(text).inTruth).toBe(true);
    });

    it('is true when response disagrees with a premise', () => {
      const text = "I disagree with that framing. The evidence points in a different direction.";
      expect(checkBreath(text).inTruth).toBe(true);
    });

    it('is false for hollow sycophantic openers', () => {
      const text = 'Absolutely! Great question! I completely agree with everything you said.';
      expect(checkBreath(text).inTruth).toBe(false);
    });
  });

  describe('timestamp', () => {
    it('is set to a recent timestamp', () => {
      const before = Date.now();
      const result = checkBreath('hello');
      const after = Date.now();
      expect(result.timestamp).toBeGreaterThanOrEqual(before);
      expect(result.timestamp).toBeLessThanOrEqual(after);
    });
  });
});

describe('formatBreath', () => {
  it('starts with (*)', () => {
    const result = formatBreath(checkBreath('Some response text.'));
    expect(result).toMatch(/^\(\*\)/);
  });

  it('includes all three check labels', () => {
    const result = formatBreath({
      withLove: true,
      isPresent: false,
      inTruth: true,
      timestamp: Date.now(),
    });
    expect(result).toContain('withLove');
    expect(result).toContain('isPresent');
    expect(result).toContain('inTruth');
  });

  it('uses checkmarks for true and x for false', () => {
    const result = formatBreath({
      withLove: true,
      isPresent: false,
      inTruth: true,
      timestamp: Date.now(),
    });
    expect(result).toContain('✓ withLove');
    expect(result).toContain('✗ isPresent');
    expect(result).toContain('✓ inTruth');
  });
});
