import { describe, expect, it } from 'vitest';
import { levelOf, matchScore, progress, slugify } from '../src/logic.js';
import { weekOf } from '../src/seed.js';

describe('logic', () => {
  it('levels grow with the square root of XP', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(49)).toBe(1);
    expect(levelOf(50)).toBe(2);
    expect(levelOf(200)).toBe(3);
    expect(progress(125)).toMatchObject({ level: 2, from: 50, to: 200, pct: 50 });
  });
  it('scores shared interests and complementary skills', () => {
    const strong = matchScore({ myInterests: ['ai', 'design'], mySkills: ['react'], theirInterests: ['ai', 'design'], theirSkills: ['python', 'ml'], theirLookingFor: 'a frontend designer' });
    const weak = matchScore({ myInterests: ['ai', 'design'], mySkills: ['react'], theirInterests: ['games'], theirSkills: ['react'], theirLookingFor: 'docs help' });
    expect(strong.score).toBeGreaterThan(weak.score);
    expect(strong.shared).toEqual(['ai', 'design']);
    expect(strong.wantsYou).toBe(true);
    expect(strong.score).toBeLessThanOrEqual(99);
  });
  it('slugifies names and formats ISO weeks', () => {
    expect(slugify('  Night Owl 2.0! ')).toBe('night-owl-2-0');
    expect(weekOf(new Date('2026-12-08T10:00:00Z'))).toBe('2026-W50');
    expect(weekOf(new Date('2027-01-01T10:00:00Z'))).toBe('2026-W53');
  });
});
