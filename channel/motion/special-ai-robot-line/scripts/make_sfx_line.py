#!/usr/bin/env python3
"""Sound design for special-ai-robot-line, written in code. No music; the voice stays on top.

Every event sits on a voiceover word time of take 1 (same times as assets/cine.js and compositions/hud.html).
Synth helpers come from make_sfx.py (its part above the "events" marker is executed here). Fixed seed.
Usage: python3 scripts/make_sfx_line.py assets/audio/sfx.wav
"""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "make_sfx.py")).read().split("# ---------------- events ----------------")[0]
exec(src)


def blip(f=1400, sec=0.09):
    t = np.arange(int(sec * SR)) / SR
    return norm(np.sin(2 * np.pi * (f + 900 * t) * t) * np.exp(-t * 40))


def shutter_click():
    t = np.arange(int(0.18 * SR)) / SR
    y = hp(noise(0.18), 2500) * (np.exp(-((t - 0.01) ** 2) / 0.00002) + 0.8 * np.exp(-((t - 0.09) ** 2) / 0.00002))
    return norm(y + 0.3 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60))


def kaching():
    a = tick(2600, 0.06, 70); b = chime([2093, 2637, 3136], 0.9, 6)
    y = np.zeros(int(1.0 * SR)); y[:len(a)] += a * 0.8; y[int(0.06 * SR):int(0.06 * SR) + len(b)] += b
    return norm(y)


def roll(sec=0.45):  # number counter rattle
    y = np.zeros(int(sec * SR))
    for i in range(int(sec / 0.05)):
        s = tick(1500 + i * 60, 0.03, 120); j = int(i * 0.05 * SR); y[j:j + len(s)] += s * 0.6
    return norm(y)


def jet(sec=0.6):
    t = np.arange(int(sec * SR)) / SR
    return norm(bp(noise(sec), 300, 3000) * np.minimum(1, t / 0.4) * np.minimum(1, (sec - t) / 0.05))


def rumble(sec=1.8):
    t = np.arange(int(sec * SR)) / SR
    return norm(lp(noise(sec), 160) * np.minimum(1, t / 0.2) * np.exp(-t * 1.2))


# ---------------- events ----------------
place(boom(1.0, 80, 40, 4), 0.0, -18); place(whoosh(0.5, 300, 8000, 0.3), 0.02, -22)
place(whoosh(0.6, 300, 7000, 0.6), 2.5, -18)
for i in range(26): place(pop(700 + (i % 5) * 120, 0.08), 3.0 + i * 0.085, -27 - (i % 3), pan=((i % 7) - 3) / 4)   # robots drop in
place(boom(0.9, 70, 38, 4), 5.15, -19); place(chime([784, 1175], 0.7, 6), 5.15, -22)
place(whoosh(0.45, 300, 6000, 0.6), 5.8, -21)
place(roll(0.45), 9.44, -22); place(kaching(), 9.9, -17)                                                         # ten grand
place(whoosh(0.45, 300, 6000, 0.6), 11.1, -21); place(riser(0.8, 300, 0.8), 13.6, -27); place(paper(0.5), 14.6, -20)   # sheet
place(whoosh(0.5, 300, 8000, 0.5), 15.2, -20); place(thud(0.5, 90), 16.06, -14); place(boom(0.6, 90, 45, 6), 16.06, -18)  # shove
place(roll(0.45), 17.09, -22); place(kaching(), 17.55, -17)
for i in range(14): place(tick(2200 + (i % 4) * 300, 0.05, 90), 18.64 + i * 0.05, -25)                          # token coins
place(whoosh(0.45, 300, 6000, 0.6), 20.0, -21)
place(roll(0.45), 22.29, -22); place(kaching(), 22.75, -16); place(boom(0.8, 70, 40, 4), 22.75, -21)            # two million
for i in range(3): place(tick(900, 0.08, 40), 24.4 + i * 0.12, -19)                                             # nine (clock)
place(whoosh(0.45, 300, 6000, 0.6), 24.9, -21)
for s in [25.12, 25.6, 26.16]: place(jet(0.4), s - 0.35, -26); place(blip(1800, 0.1), s, -21)                    # video bots fly in
for s in [26.88, 27.08, 28.24, 28.46, 28.96]: place(shutter_click(), s, -16)
place(whoosh(0.5, 300, 7000, 0.6), 29.7, -20); place(jet(0.6), 29.85, -18)
place(boom(1.6, 70, 30, 2.6), 30.4, -12); place(rumble(1.5), 30.4, -18); place(thud(0.6, 70), 30.4, -14)      # Grok crash
place(roll(0.45), 31.28, -22); place(kaching(), 31.74, -16)
place(rumble(1.2), 32.9, -21); place(jet(0.8), 32.96, -21)                                                      # rocket
place(whoosh(0.5, 300, 6000, 0.6), 33.6, -21); place(blip(900, 0.12), 34.32, -22)
place(whoosh(0.6, 300, 7000, 0.7), 35.2, -22)
place(boom(1.6, 55, 30, 2.0), 36.96, -19)                                                                       # dead silent
place(paper(0.6), 38.9, -18); place(paper(0.4), 40.2, -20); place(riser(0.5, 400, 1.0), 40.1, -26)
place(boom(0.9, 70, 40, 4), 40.56, -19); place(chime([523, 784], 0.9, 4), 40.6, -22)
place(whoosh(0.5, 300, 6000, 0.6), 42.1, -21)
for s in [44.71, 45.35]: place(tick(1600, 0.06, 80), s, -19)
place(riser(1.4, 160, 2.0), 46.3, -22); place(shimmer(1.6, 1046), 47.6, -24)                                    # shutter lifts, light
for s in [48.8, 50.72, 53.52]: place(pop(900, 0.12), s, -17); place(chime([1047, 1568], 0.5, 8), s + 0.02, -24)
place(boom(0.9, 70, 40, 4), 56.64, -21); place(chime([784, 1175, 1568], 1.2, 3), 56.7, -22)
place(shimmer(1.0, 1320), 57.55, -22); place(riser(0.9, 200, 1.5), 57.5, -24)

# write
peak = np.max(np.abs(mix)) + 1e-9
mix *= min(1.0, db(-1.0) / peak)
from scipy.io import wavfile
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[1])), exist_ok=True)
wavfile.write(sys.argv[1], SR, (mix * 32767).astype(np.int16))
print("sfx", sys.argv[1], f"{TOTAL:.2f} s")
