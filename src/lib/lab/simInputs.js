// Simulation slider/button inputs for the Circuit Lab.
//
// One `knob` value drives both the Street Light's light level and the
// Knob Servo's potentiometer, so the inputs must be reset whenever a
// different template or build is loaded — otherwise a slider set for one
// project silently becomes the starting position of the next. Saved builds
// do not store slider positions, so resetting on load loses nothing saved.
// A fresh object each call: callers mutate via setInputs spreads, and a
// shared default object would leak between mounts.
export const defaultSimInputs = () => ({
  buttonPressed: false,
  objectCm: 30,
  motorSpeed: 200,
  knob: 50,
});
