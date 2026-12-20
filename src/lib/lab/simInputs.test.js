import { describe, it, expect } from 'vitest';
import { defaultSimInputs } from './simInputs';

describe('defaultSimInputs', () => {
  it('starts every template at the same neutral slider positions', () => {
    expect(defaultSimInputs()).toEqual({
      buttonPressed: false, objectCm: 30, motorSpeed: 200, knob: 50,
    });
  });

  it('returns a fresh object, so one template cannot mutate the next one\'s start', () => {
    const streetLight = defaultSimInputs();
    streetLight.knob = 100; // light slider dragged to full brightness
    expect(defaultSimInputs().knob).toBe(50); // Knob Servo starts centred
  });
});
