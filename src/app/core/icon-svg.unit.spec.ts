import { describe, expect, it } from 'vitest';
import { iconSVG } from './icon-svg';
import { ICONS, NAMES } from './icons';

describe('iconSVG colour substitution (the ="C" trap)', () => {
  it('replaces every ="C" colour slot with the colour value', () => {
    const svg = iconSVG('umbrella', '#abcdef'); // umbrella uses both fill="C" and stroke="C"
    expect(svg).not.toContain('="C"');
    expect(svg).toContain('fill="#abcdef"');
    expect(svg).toContain('stroke="#abcdef"');
  });

  it('does NOT corrupt cubic-Bézier C commands in path data', () => {
    // heart's path uses uppercase C curve commands (e.g. "84C20 64"); replacing a
    // bare C would corrupt the path and paint blank. Only the quoted slot changes.
    expect(ICONS['heart']).toMatch(/C\d/); // sanity: heart really has a C command
    const svg = iconSVG('heart', '#123456');
    expect(svg).toContain('fill="#123456"');
    expect(svg).toMatch(/C\d/); // the C curve command survived untouched
    expect(svg).not.toContain('="C"');
  });

  it('embeds rotation as a transform (visual only)', () => {
    expect(iconSVG('star', '#fff', 30)).toContain('rotate(30deg)');
    expect(iconSVG('star', '#fff')).toContain('rotate(0deg)');
  });

  it('every icon substitutes cleanly for an arbitrary colour', () => {
    for (const name of NAMES) {
      expect(iconSVG(name, '#00ff00'), name).not.toContain('="C"');
    }
  });
});
