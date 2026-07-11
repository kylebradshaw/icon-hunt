import { afterEach, describe, expect, it, vi } from 'vitest';
import { SoundService } from './sound.service';

/**
 * A minimal fake AudioContext that records the node graph. This is the audio
 * analogue of the pixel render tests: it proves each sound actually *schedules*
 * oscillators (a silently-dead sound path would pass a smoke test by not throwing).
 */
class FakeParam {
  value = 0;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class FakeNode {
  connect = vi.fn((next: unknown) => next);
}

class FakeOscillator extends FakeNode {
  type = '';
  frequency = new FakeParam();
  start = vi.fn();
  stop = vi.fn();
}

class FakeBufferSource extends FakeNode {
  buffer: unknown = null;
  start = vi.fn();
  stop = vi.fn();
}

class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = new FakeNode();
  oscillators: FakeOscillator[] = [];
  sources: FakeBufferSource[] = [];
  resume = vi.fn(() => Promise.resolve());

  createOscillator(): FakeOscillator {
    const o = new FakeOscillator();
    this.oscillators.push(o);
    return o;
  }
  createGain() {
    return Object.assign(new FakeNode(), { gain: new FakeParam() });
  }
  createBiquadFilter() {
    return Object.assign(new FakeNode(), { type: '', frequency: new FakeParam(), Q: new FakeParam() });
  }
  createBuffer(_ch: number, len: number) {
    return { getChannelData: () => new Float32Array(len) };
  }
  createBufferSource(): FakeBufferSource {
    const s = new FakeBufferSource();
    this.sources.push(s);
    return s;
  }
}

/** Install the fake, build a service, and hand back both. */
function setup(): { svc: SoundService; ctx: () => FakeAudioContext | null } {
  let created: FakeAudioContext | null = null;
  vi.stubGlobal(
    'AudioContext',
    class extends FakeAudioContext {
      constructor() {
        super();
        created = this;
      }
    },
  );
  return { svc: new SoundService(), ctx: () => created };
}

afterEach(() => vi.unstubAllGlobals());

describe('SoundService', () => {
  it('pop schedules and starts an oscillator', () => {
    const { svc, ctx } = setup();
    svc.pop();
    expect(ctx()!.oscillators).toHaveLength(1);
    expect(ctx()!.oscillators[0].start).toHaveBeenCalled();
    expect(ctx()!.oscillators[0].stop).toHaveBeenCalled();
  });

  it('buzz, cheer and sad all schedule their tones; cheer adds noise sparkles', () => {
    const { svc, ctx } = setup();
    svc.buzz();
    expect(ctx()!.oscillators).toHaveLength(2);
    svc.cheer();
    expect(ctx()!.oscillators.length).toBeGreaterThanOrEqual(2 + 6);
    expect(ctx()!.sources.length).toBeGreaterThanOrEqual(2); // fireworks crackle
    svc.sad();
    expect(ctx()!.oscillators.length).toBeGreaterThanOrEqual(2 + 6 + 3);
    for (const o of ctx()!.oscillators) expect(o.start).toHaveBeenCalled();
  });

  it('muted suppresses playback entirely', () => {
    const { svc, ctx } = setup();
    svc.toggleMuted();
    svc.pop();
    svc.cheer();
    svc.sad();
    expect(ctx()).toBeNull(); // never even built a context
    svc.toggleMuted(); // back on — sound resumes
    svc.pop();
    expect(ctx()!.oscillators).toHaveLength(1);
  });

  it('unlock resumes a suspended context (so timer-driven sounds can play)', () => {
    const { svc, ctx } = setup();
    svc.unlock();
    ctx()!.state = 'suspended';
    svc.unlock();
    expect(ctx()!.resume).toHaveBeenCalled();
  });

  it('no-ops without Web Audio (Node, ancient browsers) instead of throwing', () => {
    const svc = new SoundService(); // no AudioContext global stubbed
    expect(() => {
      svc.unlock();
      svc.pop(5);
      svc.buzz();
      svc.cheer();
      svc.sad();
      svc.toggleMuted(); // and no localStorage either
    }).not.toThrow();
  });
});
