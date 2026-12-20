// Approximate Indian retail prices (₹) for common school robotics parts, based on
// typical 2026 online-store prices (Robu, Amazon.in, local electronics markets).
// Prices vary by seller and quality — shown as a range for budgeting only.
const PRICE_TABLE = [
  [/arduino uno/i, 450, 750], [/arduino nano/i, 300, 450], [/arduino mega/i, 900, 1400], [/esp32/i, 380, 600], [/esp8266|nodemcu/i, 250, 380],
  [/raspberry pi pico/i, 400, 550], [/raspberry pi/i, 4500, 7000],
  [/tcrt5000|ir sensor|ir obstacle|ir module/i, 45, 80], [/line sensor array|5.channel|qtr/i, 250, 450], [/hc-?sr04|ultrasonic/i, 70, 130],
  [/dht22|am2302/i, 220, 320], [/dht11/i, 90, 150], [/bmp280|bme280/i, 110, 350], [/mpu.?6050|\bimu\b|gyro/i, 140, 220], [/\bldr\b|photoresistor/i, 5, 15],
  [/\bpir\b/i, 70, 120], [/soil moisture/i, 60, 110], [/gas sensor|mq-?\d/i, 120, 200], [/rain sensor/i, 60, 100], [/flame sensor/i, 40, 80],
  [/l298n|motor driver/i, 140, 220], [/tb6612/i, 180, 280], [/pca9685/i, 280, 380],
  [/hc-?05|hc-?06|bluetooth/i, 240, 350], [/\boled\b/i, 180, 280], [/16x2|lcd/i, 120, 250], [/i2c (module|adapter)/i, 60, 100], [/7.segment/i, 15, 40],
  [/mg996r/i, 300, 450], [/mg90s/i, 180, 260], [/sg90|servo/i, 90, 150],
  [/n20/i, 250, 400], [/bo motor|dc motor|tt motor|gear motor|geared motor/i, 70, 130], [/stepper|28byj/i, 140, 220],
  [/chassis/i, 280, 550], [/wheel/i, 40, 90], [/caster/i, 40, 80], [/robot arm kit|acrylic arm/i, 600, 1200],
  [/18650/i, 180, 300], [/9\s?v battery/i, 40, 90], [/aa\b|battery pack|battery holder/i, 60, 150], [/li-?po/i, 500, 1100], [/power bank/i, 500, 900],
  [/buck|lm2596|regulator/i, 60, 120], [/breadboard/i, 70, 150], [/jumper|wires/i, 60, 120], [/resistor/i, 2, 5], [/\bleds?\b/i, 2, 6], [/push button|switch/i, 5, 25],
  [/buzzer/i, 15, 40], [/relay/i, 60, 120], [/potentiometer/i, 15, 35], [/capacitor/i, 3, 10], [/usb cable/i, 60, 150],
  [/power supply|adapter/i, 150, 300], [/water pump|mini pump/i, 80, 160], [/transistor/i, 2, 6], [/dustbin|\bbin\b|container|bottle|\bbox\b/i, 50, 150], [/temperature sensor|lm35|thermistor/i, 60, 150], [/webcam|camera module|esp32-cam/i, 300, 700], [/notebook/i, 40, 80], [/potted plant|plant pot/i, 30, 100], [/drone frame/i, 350, 700],
  [/\btape\b/i, 30, 60], [/screws|nuts|standoff/i, 50, 120], [/glue/i, 40, 120], [/cardboard|foam board/i, 30, 80],
];

const WORD_QTY = { two: 2, three: 3, four: 4, five: 5, six: 6, pair: 2 };

function priceOne(part) {
  const text = String(part).trim();
  // "Optional" extras and a computer/phone the student already uses for the
  // lesson are not a purchase, so they add ₹0 rather than a made-up price.
  if (/\boptional\b/i.test(text) || /^(a |an |the )?(computer|laptop|phone|smartphone|tablet)\b/i.test(text)) {
    return { lo: 0, hi: 0, qty: 1 };
  }
  const qty = Number((text.match(/^(\d+)\s*x\b/i) || [])[1]
    || (text.match(/\((\d+)\)/) || [])[1]
    || WORD_QTY[(text.match(/^(two|three|four|five|six|pair)\b/i) || [])[1]?.toLowerCase()]
    || 1);
  for (const [re, lo, hi] of PRICE_TABLE) if (re.test(text)) return { lo: lo * qty, hi: hi * qty, qty };
  return null;
}

export function priceOf(component) {
  // Bundled lines ("LED and buzzer", "Breadboard and jumper wires") price
  // every part in the bundle, not just the first pattern that matches.
  const parts = String(component).split(/\s+and\s+|\s*\+\s*/i).filter(Boolean);
  if (parts.length > 1) {
    const priced = parts.map(priceOne).filter(Boolean);
    if (priced.length) {
      return { lo: priced.reduce((s, r) => s + r.lo, 0), hi: priced.reduce((s, r) => s + r.hi, 0), qty: 1 };
    }
    return null;
  }
  return priceOne(component);
}

export function estimateBOM(components = []) {
  const rows = components.map(c => ({ name: c, price: priceOf(c) }));
  const known = rows.filter(r => r.price);
  return { rows, lo: known.reduce((s, r) => s + r.price.lo, 0), hi: known.reduce((s, r) => s + r.price.hi, 0), unknown: rows.length - known.length };
}

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

// ── Reward Shop maths (pure, so the odds shown are the odds paid) ──────────

/** Can the student afford `cost` with `coins`? If not, how many more? */
export function affordability(coins, cost) {
  const have = Math.max(0, Number(coins) || 0);
  const price = Math.max(0, Number(cost) || 0);
  return { affordable: have >= price, need: Math.max(0, price - have) };
}

/**
 * Honest mystery-box disclosure. Each reward is a uniform whole number in
 * [min, max] (see openMysteryBox in gamification.js), so the expected value
 * is the midpoint and the chance of getting your coins back can be counted
 * exactly. Boxes are coin-negative on average by design: you trade coins
 * for XP. `netCoins` is negative for every current box — say so in the UI.
 */
export function mysteryBoxStats(box) {
  const rewards = box?.rewards || [];
  const cost = Math.max(0, Number(box?.cost) || 0);
  const sum = (type, f) => rewards.filter(r => r.type === type).reduce((s, r) => s + f(r), 0);
  const expectedCoins = sum('coins', r => (r.min + r.max) / 2);
  const expectedXp = sum('xp', r => (r.min + r.max) / 2);
  // Exact distribution of total coins returned (convolution of uniforms).
  let dist = new Map([[0, 1]]);
  for (const r of rewards.filter(x => x.type === 'coins')) {
    const next = new Map();
    const n = r.max - r.min + 1;
    for (const [total, p] of dist) {
      for (let v = r.min; v <= r.max; v++) next.set(total + v, (next.get(total + v) || 0) + p / n);
    }
    dist = next;
  }
  let breakEvenChance = 0; // coins back >= cost
  for (const [total, p] of dist) if (total >= cost) breakEvenChance += p;
  return {
    cost,
    expectedCoins,
    expectedXp,
    netCoins: expectedCoins - cost,
    coinRange: [sum('coins', r => r.min), sum('coins', r => r.max)],
    xpRange: [sum('xp', r => r.min), sum('xp', r => r.max)],
    breakEvenChance,
  };
}
