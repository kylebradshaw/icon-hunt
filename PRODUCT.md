# Product

## Register

product

## Users

**Primary — the kid in the back seat.** A pre- or early-reader (roughly ages 3–8),
buckled into a moving car, holding a phone one-handed. They may feel a little carsick,
may be offline (no cell signal on the highway), and have no adult free to help. The
game has to be fully self-serve: they can start it, play it, and put it down without
reading a word or asking for anything.

**Secondary — the parent up front.** Installs it, maybe picks a difficulty once, then
hands the phone back and stops thinking about it. Their job-to-be-done is "buy myself
twenty quiet minutes I don't have to supervise or worry about."

**The job:** turn dead car time into gentle, low-stakes play that keeps a small child
happily occupied and asks nothing of a grown-up.

## Product Purpose

SPOTTED is a road-trip "find the matching icon in the grid" game. Look at the target
cards up top, then tap every matching icon on the big board — same shape *and* colour,
watching out for near-miss decoys (rotation is visual noise and never matters).

It exists to make car time kinder. No ads, no coin store, no accounts, no purchases,
no way to really "lose" — Easy has no clock at all. Three modes (Easy / Go! / Wild!)
scale the grid, timer, and decoy trickiness so the same game grows with the kid.

**Success looks like:** a young child picks up the phone and plays contentedly on
their own, and a parent trusts the game enough to hand it over without a second
thought. Not screen time maximised — a calm, self-contained ride.

## Brand Personality

Warm, chunky, and candy-bright — playful without ever being frantic. This is
Claymorphism with a point of view: soft 3D "clay" panels, a bright but not neon
palette, rounded display type (Baloo 2) over a friendly body face (Comic Neue), and an
icon set given its own fixed "house style" tilt so it reads as *its own thing*, not
stock glyphs.

The voice is encouraging and tiny-words-simple. Wins get real celebration ("YAY!",
"NICE!", fireworks, a combo streak); a miss is a soft "oops!", never a scolding, never
a scary red. Kid-facing labels stand in for words that don't read well alone.

**Three words:** playful, cozy, kind.

**Emotional goal:** delight and calm confidence. Every joyful moment is earned, but
calm is the resting state — the game punctuates with delight, it never overstimulates.

## Anti-references

- **The loud hyper mobile-game.** No ads, no coin/gem store, no punishing countdowns,
  no nag screens or dark patterns, no dopamine-slot-machine reward loop. Timers add
  time on a hit and Easy has none; the game is generous, not extractive.
- **Clinical flat edtech.** Not a gray, worksheet-y "learning app." It's a toy first —
  warmth, texture, and play carry it, not quiz-app sterility or a progress-report vibe.
- **Babyish toddler UI.** Not ABC-blocks, not primary-primary crayon colours, not a
  dumbed-down "my first app." It has genuine game depth (combos, the queue mechanic,
  a real Wild! tier) under the friendly surface — playful, not infantile.
- **Generic AI candy gradient.** Not the default glossy purple-gradient app with no
  opinion. The committed clay identity and hand-tuned icon house style are the whole
  point; resist smoothing it back toward the template.

## Design Principles

1. **Playable with thumbs, not eyes on text.** A nonreader can start, play, and stop
   unaided. Every core action is a big, forgiving tap; nothing requires reading to
   succeed. Words are garnish, never a gate.
2. **Kind by default.** The game never punishes. Misses are soft (gentle colour, small
   penalty), Easy is a no-clock zen mode a queasy kid can abandon mid-round, and
   feedback celebrates more than it corrects.
3. **The car is the room.** Design for a small screen in motion — possibly offline,
   possibly one-handed, with a rider who may feel sick. Reduced-motion, high contrast,
   offline-safe fonts, and safe-area insets all serve that physical scene, not decoration.
4. **Its own playful thing, not stock.** The chunky clay identity and the icons' fixed
   house-style tweaks make SPOTTED read as a character. When in doubt, keep the point
   of view; don't regress toward the generic candy-app default.
5. **Earn the celebration, keep the calm.** Wins are genuinely celebrated (fireworks,
   floats, streaks) but restraint is the baseline. Delight is a punctuation mark, not
   the whole sentence.

## Accessibility & Inclusion

Target **WCAG 2.1 AA**, verified rather than assumed:

- **Contrast is checked, not eyeballed.** Body/ink text clears ≥4.5:1 on its
  background; the primary purple carries white text above 4.5:1. Tinted surfaces use
  the ink ramp, not light gray.
- **Reduced motion is a health requirement, not a nicety.** Reading a screen in a
  moving car causes nausea, so `prefers-reduced-motion` zeroes animations and hides the
  rising floats entirely — every animated cue has a static end-state.
- **Feedback is never colour-only.** A found cell gets a checkmark badge as well as a
  colour/opacity change, so the "got it" signal survives colour-blindness.
- **Large, forgiving tap targets** (controls ≥48–52px; big board cells) for small
  hands on a bumpy road.
- **Full keyboard play** on the web build (visible focus rings, a travelling
  keyboard-focus highlight, focus trapped inside modals).
- **Respects the device's edges** — safe-area insets keep content clear of the notch,
  Dynamic Island, and home indicator in every orientation.
- **Offline-resilient typography** — system rounded + Comic Sans fallbacks so the game
  still looks right when Google Fonts can't load on the highway.

---

<!--
Register, primary audience (kid-solo), the four anti-references, and the "cozy calm-fun
with earned celebration" feel were inferred from the codebase during `impeccable init`
(the interview round timed out). All four are strongly supported by the build, but
they're the parts most worth confirming — adjust here if any don't match your intent.
-->
