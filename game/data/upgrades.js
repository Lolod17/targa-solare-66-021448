/* TARGA SOLARE '66 — 18 Paddock Refit Upgrades (Pick 1 of 3 between races) */
window.Targa = window.Targa || {};

window.Targa.UPGRADES = [
  // COMPOUND & GROOVE (Core Hook!)
  {
    id: 'soft-chalk-slicks',
    name: 'Soft Chalk-Compound Slicks',
    category: 'Groove',
    tag: 'GROOVE +35%',
    desc: 'Lays 40% thicker rubber per drift and unlocks +14% extra grip inside the darkened racing groove.',
    statDelta: { grooveBonus: 0.14, rubberRate: 0.40 },
    rarity: 'Signature'
  },
  {
    id: 'grooved-tread',
    name: 'Hand-Cut Groove Treads',
    category: 'Groove',
    tag: 'MARBLES -45%',
    desc: 'Slices cleanly through off-line ochre dust; cuts off-groove traction loss nearly in half.',
    statDelta: { dustResist: 0.45, grip: 0.05 },
    rarity: 'Standard'
  },
  {
    id: 'wide-magnesium-rims',
    name: 'Wide Magnesium Knock-Offs',
    category: 'Groove',
    tag: 'APEX +12%',
    desc: 'Wider contact patch stabilizes high-speed drifts and boosts cornering grip across all laps.',
    statDelta: { grip: 0.12, rubberRate: 0.20 },
    rarity: 'Standard'
  },
  {
    id: 'heated-tire-blankets',
    name: 'Pre-Warmed Canvas Blankets',
    category: 'Groove',
    tag: 'LAP 1 GRIP',
    desc: 'Starts the car with warm rubber on Lap 1 so you can paint the ideal line from turn one.',
    statDelta: { accel: 0.08, rubberRate: 0.35 },
    rarity: 'Standard'
  },
  {
    id: 'double-rubber-bias',
    name: 'Dual-Compound Rear Bias',
    category: 'Groove',
    tag: 'EXIT +16%',
    desc: 'Rear tires bite hard when exiting a darkened groove corner, launching you down the straight.',
    statDelta: { grooveBonus: 0.16, accel: 0.06 },
    rarity: 'Signature'
  },

  // AERO & SLIPSTREAM
  {
    id: 'venturi-nose',
    name: 'Perforated Venturi Nose',
    category: 'Aero',
    tag: 'DRAFT +30%',
    desc: 'Captures rival wake from 35% farther behind and charges Overdrive pressure rapidly.',
    statDelta: { draftCharge: 0.30, draftSpeed: 0.08 },
    rarity: 'Signature'
  },
  {
    id: 'kamm-tail-cowling',
    name: 'Kamm-Tail Alloy Cowling',
    category: 'Aero',
    tag: 'TOP +14 KM/H',
    desc: 'Hand-hammered aluminum tail slices Riviera headwinds for higher terminal straight speed.',
    statDelta: { topSpeed: 0.09 },
    rarity: 'Standard'
  },
  {
    id: 'louvred-bonnet',
    name: 'Louvred Cooling Bonnet',
    category: 'Aero',
    tag: 'BOOST +25%',
    desc: 'Extends Overdrive boost duration by 25% without overheating the inline-six.',
    statDelta: { boostDuration: 0.25, topSpeed: 0.04 },
    rarity: 'Standard'
  },
  {
    id: 'perspex-aero-screen',
    name: 'Low-Cut Perspex Windscreen',
    category: 'Aero',
    tag: 'DRAG -12%',
    desc: 'Shaves frontal drag for crisp mid-range pull between 130 and 210 KM/H.',
    statDelta: { topSpeed: 0.06, accel: 0.05 },
    rarity: 'Standard'
  },

  // POWERTRAIN
  {
    id: 'twin-weber-carbs',
    name: 'Triple-Choke Weber 45s',
    category: 'Powertrain',
    tag: 'ACCEL +15%',
    desc: 'Immediate throttle bark out of slow hairpins with crackling exhaust over-run.',
    statDelta: { accel: 0.15 },
    rarity: 'Signature'
  },
  {
    id: 'close-ratio-5speed',
    name: 'Close-Ratio 5-Speed Gate',
    category: 'Powertrain',
    tag: 'SHIFT +12%',
    desc: 'Tighter gear ratios keep the engine screaming in the powerband through chicane complexes.',
    statDelta: { accel: 0.10, topSpeed: 0.04 },
    rarity: 'Standard'
  },
  {
    id: 'tuned-megaphone-pipes',
    name: 'Tuned Megaphone Exhaust',
    category: 'Powertrain',
    tag: 'OVERDRIVE +18%',
    desc: 'Higher exhaust scavenging gives Overdrive bursts an extra +18 KM/H slingshot punch.',
    statDelta: { draftSpeed: 0.14, topSpeed: 0.05 },
    rarity: 'Signature'
  },
  {
    id: 'high-compression-pistons',
    name: 'Forged High-Comp Pistons',
    category: 'Powertrain',
    tag: 'POWER +10%',
    desc: 'Raises redline to 8,400 RPM for relentless pull up coastal climbs.',
    statDelta: { topSpeed: 0.07, accel: 0.07 },
    rarity: 'Standard'
  },
  {
    id: 'lightened-flywheel',
    name: 'Machined Light Flywheel',
    category: 'Powertrain',
    tag: 'APEX LAUNCH',
    desc: 'Instantaneous throttle snap after every clean Apex Clip.',
    statDelta: { accel: 0.11, apexBoost: 0.25 },
    rarity: 'Standard'
  },

  // CHASSIS & BRAKES
  {
    id: 'magnesium-brake-ducts',
    name: 'Magnesium Drum Brake Ducts',
    category: 'Chassis',
    tag: 'BRAKE +24%',
    desc: 'Dive 20 meters deeper into hairpins before touching the pedal.',
    statDelta: { braking: 0.24, grip: 0.04 },
    rarity: 'Standard'
  },
  {
    id: 'limited-slip-diff',
    name: 'ZF Limited-Slip Differential',
    category: 'Chassis',
    tag: 'DRIFT CONTROL',
    desc: 'Turns wild tail-out slides into surgical, speed-preserving power drifts.',
    statDelta: { driftControl: 0.25, grip: 0.08 },
    rarity: 'Signature'
  },
  {
    id: 'tubular-spaceframe',
    name: 'Drilled Tubular Spaceframe',
    category: 'Chassis',
    tag: 'AGILITY +14%',
    desc: 'Sheds 48 kg of dry weight for lightning quick direction changes in S-bends.',
    statDelta: { turnRate: 0.14, accel: 0.06 },
    rarity: 'Standard'
  },
  {
    id: 'anti-roll-torsion',
    name: 'Stiffened Torsion Bar',
    category: 'Chassis',
    tag: 'KERB RIDE',
    desc: 'Lets you ride painted red-and-cream kerbs flat-out without unsettling the nose.',
    statDelta: { kerbGrip: 0.35, grip: 0.06 },
    rarity: 'Standard'
  }
];
