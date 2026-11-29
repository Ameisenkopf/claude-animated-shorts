# "The Fossil Feud" soundtrack: an original score (composed here, synthesized with instruments.py), procedural effects
# on the picture's event times (sfx_gen.py), and the mix with the narration (voice/voice.wav, gain only).
# Standard mix of the series: music +3 dB, SFX -6 dB, voice unchanged (relative to the house reference levels below).
# Output: mix.wav (48 kHz stereo, exactly the film's length), stem_*.wav, cues.md.
import json, os, sys
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, true_peak, lp, hp, bp, st, read_wav, write_wav, tt, phase, colored, smooth_noise, momentary_max
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
FPS, TOTAL = 30, 2106
DUR = TOTAL / FPS
N = ns(DUR)
F = I.m2f

# ---------------------------------------------------------------- picture times (from story.ts / cast.ts)
SHOT = {1: 0, 2: 168, 3: 300, 4: 370, 5: 490, 6: 636, 7: 711, 8: 822, 9: 858, 10: 966, 11: 1098, 12: 1198, 13: 1287,
        14: 1362, 15: 1515, 16: 1704, 17: 1875, 18: 1920}
st_ = {k: v / FPS for k, v in SHOT.items()}
BLAST_HOOK, BLAST = 3.36, 33.74
BONE_LAND = 41.55 + np.sqrt((9 - (-2.2 + 0.25)) * 2 / 9.8)

# ---------------------------------------------------------------- music
class Bus:
    def __init__(self): self.x = np.zeros((2, N))
    def add(self, y, t, p=0.0, g=1.0):
        if t < 0 or t >= DUR: return
        place(self.x, pan(y, p) if np.ndim(y) == 1 else y, t, g)

def note(fn, m, t, dur, vel, p=0.0, bus=None, **kw):
    r = rng(int(t * 1000) + m)
    if fn == "tuba": y = I.brass(F(m), dur, vel, r, "tuba", **kw)
    elif fn == "horn": y = I.brass(F(m), dur, vel, r, "horn", **kw)
    elif fn == "stab": y = I.brass(F(m), dur, vel, r, "stab", **kw)
    elif fn == "pluck": y = I.pluck(F(m), vel, r, dur=max(0.25, dur), bright=0.55)
    elif fn == "glock": y = I.glock(F(m), vel, r, dur=1.4)
    elif fn == "vibes": y = I.vibes(F(m), vel, r, dur=1.8)
    elif fn == "box": y = I.musicbox(F(m), vel, r, dur=1.8)
    elif fn == "fife": y = I.fife(F(m), dur, vel, r)
    bus.add(y, t, p)

def seq(bus, fn, t0, bpm, notes, vel=0.6, p=0.0, **kw):
    """notes: (beat, length in beats, midi) from t0"""
    q = 60 / bpm
    for b, l, m in notes:
        note(fn, m, t0 + b * q, l * q, vel, p, bus, **kw)

def music():
    B = Bus()
    r = rng(7)
    # --- hook (0-5.6): snare roll into the blast, a tuba stinger, the boom answered by a cymbal
    for k, tm in enumerate(np.arange(0.2, BLAST_HOOK - 0.1, 0.25)):
        B.add(I.snare(0.25 + 0.5 * tm / BLAST_HOOK, rng(k)), tm, 0.1)
    for tm, m in [(0.2, 38), (1.2, 38), (2.2, 37), (2.95, 36)]: note("tuba", m, tm, 0.35, 0.7, -0.2, B)
    B.add(I.cymbal(0.9, rng(2), 3.0), BLAST_HOOK, 0.0)
    B.add(I.timpani(F(38), 1.0, rng(3), 2.4), BLAST_HOOK, 0.0)
    # --- friends (5.6-12.3): a sweet glockenspiel waltz in F (the "friendship theme", used again at the end)
    THEME = [(0, 1, 72), (1, 1, 77), (2, 1, 81), (3, 2, 79), (5, 1, 77), (6, 1, 76), (7, 1, 77), (8, 3, 81),
             (12, 1, 72), (13, 1, 77), (14, 1, 81), (15, 1.5, 84), (16.5, 0.5, 82), (17, 1, 81), (18, 1, 79), (19, 3, 77)]
    t0 = st_[2] + 0.1
    seq(B, "glock", t0, 132, THEME, 0.55, 0.15)
    for bar in range(8):  # oom-pah-pah waltz bass
        tb = t0 + bar * 3 * 60 / 132
        root = [41, 36, 41, 36, 41, 34, 36, 41][bar]
        note("tuba", root, tb, 0.4, 0.45, -0.2, B)
        for k in (1, 2): note("pluck", root + 24 + [4, 7][k - 1], tb + k * 60 / 132, 0.3, 0.35, 0.3, B)
    # --- the bribe (12.3-16.3): tiptoe pizzicato in D minor, staccato
    t0 = st_[4] + 0.05
    sneak = [(0, .5, 50), (1, .5, 53), (2, .5, 57), (3, .5, 56), (4, .5, 55), (5, .5, 53), (6, .5, 52), (7, .5, 50),
             (8, .5, 50), (9, .5, 53), (10, .5, 57), (11, .5, 62), (12, 1, 61), (14, .5, 57), (15, .5, 50)]
    seq(B, "pluck", t0, 128, sneak, 0.6, -0.2)
    for k in range(0, 16, 2): note("tuba", 38 if k < 8 else 45, t0 + k * 60 / 128, 0.25, 0.35, 0.0, B)
    # --- the sea reptile (16.3-21.2): proud little fanfare, then a sad trombone fall on "tail"
    t0 = st_[5] + 0.1
    seq(B, "horn", t0, 112, [(0, .5, 65), (.5, .5, 65), (1, 1, 70), (2, 1, 74), (3, 2, 77), (6, .5, 74), (6.5, .5, 77), (7, 2, 82)], 0.6, 0.1)
    seq(B, "tuba", t0, 112, [(0, 2, 46), (3, 2, 41), (6, 2, 46)], 0.5, -0.2)
    for k, m in enumerate([58, 57, 56]): note("horn", m, 20.62 + k * 0.42, 0.36, 0.55, 0.0, B)
    note("horn", 55, 20.62 + 1.26, 0.9, 0.55, 0.0, B, fall=-4)
    # --- Marsh notices / tells (21.3-23.7): a smug little three-note figure, then mocking glock "ha-ha"
    seq(B, "pluck", 21.62, 140, [(0, .5, 62), (1, .5, 65), (2, 1, 69)], 0.6, 0.2)
    for k in range(6): note("glock", [84, 81][k % 2], 22.8 + k * 0.17, 0.2, 0.5, 0.2, B)
    # --- buy-back run (23.8-27.4): scurrying pizzicato at 168 bpm, then a deflating tuba "wah-wah"
    t0 = 23.8
    run = [(k * .5, .45, [57, 60, 64, 60, 58, 62, 65, 62][k % 8] + (2 if k >= 16 else 0)) for k in range(24)]
    seq(B, "pluck", t0, 168, run, 0.55, -0.1)
    for k in range(12): note("tuba", [45, 40][k % 2], t0 + k * 60 / 168, 0.18, 0.4, 0.0, B)
    note("tuba", 40, 26.94, 0.5, 0.65, 0.0, B, fall=-1.5); note("tuba", 39, 27.5, 0.9, 0.6, 0.0, B, fall=-3)
    # --- war (27.5-33.6): snare march, timpani, minor horn calls, climbing; cut dead before the plunger
    t0 = 28.16
    B.add(I.cymbal(0.7, rng(11), 2.0), t0, 0.0); B.add(I.timpani(F(38), 0.9, rng(12)), t0, 0)
    q = 60 / 120
    for k in range(int((33.45 - t0) / (q / 2))):
        tm = t0 + k * q / 2
        v = 0.35 + 0.35 * ((k % 4) == 0) + 0.25 * (tm - t0) / 5
        B.add(I.snare(min(0.9, v), rng(100 + k)), tm, 0.15)
    for k, m in enumerate([38, 38, 41, 38, 43, 41, 45, 44, 46, 45]):
        note("tuba", m, t0 + k * q, q * 0.8, 0.55, -0.2, B)
    seq(B, "horn", t0 + 0.5, 120, [(0, 1, 62), (1, .5, 62), (1.5, .5, 65), (2, 2, 69), (4, 1, 70), (5, .5, 69), (5.5, .5, 67), (6, 2, 69), (8, 2, 74)], 0.5, 0.15)
    B.add(I.timpani(F(38), 1.0, rng(13), 2.6), BLAST, 0.0); B.add(I.cymbal(1.0, rng(14), 3.5), BLAST, 0.0)
    # --- luckily (36.7-40.0): bright fanfare; unluckily: the same tune in minor, slowing and falling
    t0 = 36.71
    seq(B, "horn", t0, 126, [(0, .5, 70), (.5, .5, 74), (1, .5, 77), (1.5, 1.5, 82), (3.5, .5, 81), (4, .5, 79), (4.5, 1.5, 82)], 0.65, 0.1)
    seq(B, "glock", t0, 126, [(0, .5, 82), (.5, .5, 86), (1, .5, 89), (1.5, 1.5, 94)], 0.45, 0.3)
    seq(B, "tuba", t0, 126, [(0, 1.5, 46), (2, 1.5, 41), (4, 2, 46)], 0.55, -0.2)
    t0 = 40.02
    seq(B, "horn", t0, 84, [(0, .75, 70), (.75, .75, 69), (1.5, .75, 65), (2.25, 2.5, 62)], 0.5, 0.0)
    seq(B, "tuba", t0, 84, [(0, 1.5, 46), (1.5, 1.5, 45), (3, 2.5, 38)], 0.45, -0.2)
    B.add(I.triangle(0.5, rng(15)), BONE_LAND, 0.4)
    # --- the race + puzzle (42.9-50.5): fast oom-pah chase in G, a stab on "jamming", a wrong-note button
    t0 = 42.95
    q = 60 / 150
    chase = [67, 71, 74, 71, 72, 76, 79, 76, 74, 78, 81, 78, 79, 74, 71, 67]
    nb = int((50.3 - t0) / q)
    for k in range(nb):
        tm = t0 + k * q
        root = [43, 38, 48, 38, 45, 38, 43, 43][(k // 4) % 8]
        note("tuba" if k % 2 == 0 else "pluck", root if k % 2 == 0 else root + 19, tm, q * 0.5, 0.5 if k % 2 == 0 else 0.35, -0.15, B)
        if k % 2 == 0: note("fife", chase[(k // 2) % 16], tm, q * 0.9, 0.38, 0.25, B)
    note("stab", 74, 48.62, 0.25, 0.8, 0.0, B); note("stab", 73, 49.82, 0.35, 0.7, 0.0, B)
    # --- Brontosaurus (50.5-56.8): grand brass, a "wrong!" cluster on "wrong head", ticking clock pizzicato for the swap
    t0 = 50.52
    seq(B, "horn", t0, 92, [(0, 1, 58), (1, 1, 65), (2, 2, 70), (4, 1, 69), (5, 2, 74)], 0.6, 0.1)
    seq(B, "tuba", t0, 92, [(0, 2, 34), (2, 2, 41), (4, 2, 34)], 0.6, -0.2)
    for m in (61, 62, 66): note("stab", m, 53.27, 0.45, 0.6, 0.0, B)
    for k in range(14): note("pluck", [76, 71][k % 2], 54.1 + k * 0.2, 0.15, 0.45, 0.3, B)
    seq(B, "glock", 56.4, 120, [(0, .5, 79), (.5, .5, 83), (1, 1.5, 86)], 0.5, 0.2)
    # --- the bequest (56.9-62.4): gentle vibes over a slow pad, a smug little turn on "bigger"
    t0 = 56.92
    for k, (m, l) in enumerate([(69, 1), (72, 1), (76, 2), (74, 1), (72, 1), (69, 2), (71, 1), (74, 1), (79, 2), (77, 2)]):
        note("vibes", m, t0 + sum(x[1] for x in [(69, 1), (72, 1), (76, 2), (74, 1), (72, 1), (69, 2), (71, 1), (74, 1), (79, 2), (77, 2)][:k]) * 0.5, l * 0.5, 0.45, 0.2, B)
    B.add(I.pad([F(57), F(64), F(69)], 5.4, 0.35, rng(21)), t0, 0.0)
    seq(B, "glock", 61.15, 150, [(0, .5, 84), (.5, .5, 86), (1, 1, 88)], 0.45, 0.25)
    # --- Marsh never sent his: silence, then one dry triangle ping on "his"
    B.add(I.triangle(0.45, rng(22)), 63.40, 0.3)
    # --- the drawer (64.0-70.2): the friendship theme on a music box, slower, ending unresolved, then resolved
    t0 = 64.35
    seq(B, "box", t0, 104, THEME[:12], 0.5, 0.0)
    note("box", 77, t0 + 12 * 60 / 104, 1.5, 0.45, 0.0, B)
    B.add(I.pad([F(53), F(60), F(65)], 5.6, 0.25, rng(23)), t0, 0.0)
    return B.x

# ---------------------------------------------------------------- effects
def boom(r, size=1.0):
    d = 3.2
    t = tt(d)
    low = np.sin(phase(70 * (0.45 + 0.55 * np.exp(-t / 0.18)))) * np.exp(-t / 0.55) * 3.0
    nz = colored(len(t), r, 1.2)
    body = lp(nz, 900, 2) * (np.exp(-t / 0.35) + 0.4 * np.exp(-t / 1.2)) * 2.0
    crack = hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.03) * 1.2
    rumble = lp(colored(len(t), r, 1.5), 180, 2) * np.clip(t / 0.1, 0, 1) * np.exp(-t / 1.4) * 2.5
    y = (low + body + crack + rumble) * size
    return np.stack([y, np.roll(y, 37)])

def debris(r, dur=2.2, n=26):
    """rocks and bones raining down: thuds on dirt, bony clacks"""
    y = np.zeros(ns(dur))
    for i in range(n):
        tm = 0.5 + abs(r.normal(0, 0.55))
        if tm > dur - 0.2: continue
        if r.uniform() < 0.5:
            x = G.clink(r, r.uniform(900, 1900), 0.1, 0.5) * 0.6   # bone clack
        else:
            tl = tt(0.18); x = lp(r.standard_normal(len(tl)), 400) * np.exp(-tl / 0.03) * 1.2   # dirt thud
        G._place_mono(y, x * r.uniform(0.3, 1.0), tm)
    return y

def coins(r, n=9):
    y = np.zeros(ns(0.6))
    for k in range(n): G._place_mono(y, G.clink(r, r.uniform(2600, 5200), 0.1), abs(r.normal(0.05, 0.08)))
    return y

def steps(r, t0, t1, rate, scuff=0.4):
    out = []
    tm = t0
    while tm < t1:
        out.append((tm, G.stroll_step(r, scuff)))
        tm += 1 / rate * r.uniform(0.95, 1.05)
    return out

def tick(r, hi=True):
    return G.clink(r, 2400 if hi else 1900, 0.06, 0.3) * 0.5

def laugh(r, base, scale, t_len=1.2):
    """formant 'ha-ha-ha' from the template's voice model (short bursts on an open vowel)"""
    n = ns(t_len)
    t = np.arange(n) / SR
    k = 5.5
    amp = np.clip(np.sin(np.pi * k * t) ** 2, 0, 1) * np.clip(1 - t / t_len, 0, 1)
    forms = G.vowel_track(n, [(0, "a"), (t_len, "A")])
    f0 = base * (1.25 - 0.25 * t / t_len)
    y = G.vox(f0 * np.ones(n), forms, amp, r, scale, tilt=1.0, breath=0.35)
    return y + hp(r.standard_normal(n), 1500) * amp * 0.08

def sfx():
    B = Bus()
    r = rng(31)
    # beds: badlands wind (shots 1, 4, 8-10, 12-13), the hall's room tone with distant murmur (others)
    out_shots = [(0, st_[2]), (st_[4], st_[5]), (st_[8], st_[11]), (st_[12], st_[14])]
    hall_shots = [(st_[2], st_[4]), (st_[5], st_[8]), (st_[11], st_[12]), (st_[14], DUR)]
    for a, b in out_shots:
        w = G.breeze(b - a, rng(int(a * 10)), 0.5, 0.25, 700)
        w[:, :ns(0.15)] *= np.linspace(0, 1, ns(0.15)); w[:, -ns(0.15):] *= np.linspace(1, 0, ns(0.15))
        B.add(w, a, 0, 0.55)
        if b - a > 3: B.add(G.bird_chirps(b - a, rng(int(a)), 0.25, "sparrow"), a, 0.5, 0.12)
    for a, b in hall_shots:
        d = b - a
        tone = lp(colored(ns(d), rng(int(a * 7)), 1.5), 300, 2) * 0.6
        tone[:ns(0.15)] *= np.linspace(0, 1, ns(0.15)); tone[-ns(0.15):] *= np.linspace(1, 0, ns(0.15))
        B.add(tone, a, 0.0, 0.5)
        mur = sum(G.babble(d, rng(int(a) + k), 120 + 40 * k, 1.0 + 0.1 * k, 3.5, 0.5) for k in range(3))
        mur = lp(mur, 1500)
        mur[:ns(0.2)] *= np.linspace(0, 1, ns(0.2)); mur[-ns(0.2):] *= np.linspace(1, 0, ns(0.2))
        B.add(mur, a, -0.3, 0.08)
    # hook: fuse hiss, boom, debris, bones clattering down
    hiss = bp(rng(1).standard_normal(ns(1.6)), 2500, 7000, 1) * np.linspace(0.2, 1, ns(1.6)) * 0.3
    B.add(hiss, BLAST_HOOK - 1.6, 0.2)
    B.add(boom(rng(2), 1.0), BLAST_HOOK - 0.01)
    B.add(debris(rng(3)), BLAST_HOOK, 0.1)
    B.add(G.whoosh(0.5, rng(4), 0.32, 400, 2600), st_[2] - 0.32, 0.0, 0.6)   # flash into the hall
    # friends: two chuckles on "best friends"
    B.add(laugh(rng(5), 115, 1.0, 1.1), 9.14, -0.2, 0.5); B.add(laugh(rng(6), 98, 1.05, 1.1), 9.2, 0.2, 0.5)
    # bribe: bag jingle on "pays", the hand-off, the wagon rolling (creaks + rattle of bones)
    B.add(coins(rng(7)), 13.28, 0.2, 0.8); B.add(coins(rng(8), 6), 13.75, 0.3, 0.7)
    wag = G.creak(1.6, rng(9), 60, 110, G.WOOD, rough=0.2) * 0.5 + G.rattle(1.6, rng(10), 22, heavy=True) * 0.4
    B.add(wag, st_[4] + 2.2, 0.2); B.add(wag, st_[4] + 3.6, 0.3)
    for tm, x in steps(rng(11), 14.6, 16.3, 3.2, 0.8): B.add(x * 0.5, tm, 0.3)
    # the tail: a little cartoon "boing" under the trombone
    tl = tt(0.6); B.add(np.sin(phase(220 * (1 + 0.5 * np.sin(tl * 40) * np.exp(-tl / 0.2)))) * np.exp(-tl / 0.2) * 0.5, 20.66, 0.0)
    # Marsh: spyglass extends, the gentlemen laugh
    B.add(G.creak(0.35, rng(12), 600, 900, G.SMALLMETAL, rough=0.05) * 0.4, 21.6, 0.2)
    for k in range(4): B.add(laugh(rng(13 + k), 100 + 18 * k, 1.0 + 0.04 * k, 1.4), 22.84 + 0.15 * k, (k - 1.5) * 0.4, 0.55)
    # the run: fast steps, book stack rattle; "It doesn't work": the stack thumps
    for tm, x in steps(rng(20), 23.8, 26.45, 5.5, 0.5): B.add(x * 0.6, tm, 0.0)
    B.add(G.rattle(2.6, rng(21), 18, heavy=True) * 0.25, 23.8, 0.0)
    B.add(G.push_thump(rng(22)) * 0.8, 26.66, 0.0)
    # war: whoosh in, impact on "war"
    B.add(G.whoosh(0.6, rng(23), 0.45, 300, 2400), 28.16 - 0.45, 0.0, 0.7)
    B.add(G.hammer_hit(rng(24), 0.7), 28.16, 0.0)
    # spies: telescope squeak; bribe: jingle
    B.add(G.creak(0.35, rng(25), 600, 900, G.SMALLMETAL, rough=0.05) * 0.35, 29.0, -0.3)
    B.add(coins(rng(26)), 30.83, 0.2, 0.8)
    # dynamite: plunger creak + click, fuse hiss, boom, debris, settling dust (breeze swell)
    B.add(G.creak(0.25, rng(27), 200, 320, G.WOOD, rough=0.1) * 0.6, 33.35, -0.2)
    B.add(G.clink(rng(28), 1500, 0.1) * 0.6, 33.56, -0.2)
    B.add(hiss[:ns(0.3)], 33.45, 0.1)
    B.add(boom(rng(29), 1.15), BLAST - 0.01)
    B.add(debris(rng(30), 2.6, 34), BLAST, 0.0)
    B.add(G.breeze(2.0, rng(31), 0.9, 0.5, 500), 34.6, 0, 0.4)
    # luckily: polite applause in the hall
    env = np.clip(np.minimum(tt(3.2) / 0.4, (3.2 - tt(3.2)) / 0.8), 0, 1)
    B.add(G.applause(3.2, rng(32), 20, env), 37.0, 0, 0.35)
    # unluckily: a bone whistles down and clunks into the crater
    fall_t0 = BONE_LAND - 1.0
    ft = tt(1.0); B.add(np.sin(phase(1800 * (1 - 0.55 * ft))) * np.clip(ft / 0.2, 0, 1) * 0.18, fall_t0, 0.2)
    B.add(G.clink(rng(33), 900, 0.15, 0.4) * 0.9, BONE_LAND, 0.2)
    tl = tt(0.2); B.add(lp(rng(34).standard_normal(len(tl)), 400) * np.exp(-tl / 0.03), BONE_LAND, 0.2, 0.8)
    # the race: two pairs of running feet
    for k, (pp, ph) in enumerate([(-0.2, 0.0), (0.2, 0.15)]):
        for tm, x in steps(rng(40 + k), st_[13] + ph, st_[14] - 0.1, 6.0, 0.9): B.add(x * 0.55, tm, pp)
    # puzzle: piece clacks, the jam thump
    for tm in (46.48, 47.08, 47.5, 47.81, 48.09): B.add(G.clink(rng(int(tm * 100)), 1100, 0.08, 0.3) * 0.6, tm, 0.1)
    B.add(G.push_thump(rng(45)), 48.62, 0.0)
    # Brontosaurus: reveal whoosh; the swap: clock ticks, rope creak, clunk
    B.add(G.whoosh(0.8, rng(46), 0.5, 250, 1800), st_[15] - 0.4, 0.0, 0.5)
    for k in range(int((56.6 - 54.1) / 0.2)): B.add(tick(rng(50 + k), k % 2 == 0), 54.1 + k * 0.2, 0.3)
    B.add(G.creak(1.2, rng(47), 90, 150, G.WOOD, rough=0.15) * 0.5, 55.3, -0.2)
    B.add(G.hammer_hit(rng(48), 0.4), 56.55, -0.1)
    # bequest: skull knock on "leaves", the scale creaks down and clanks
    B.add(G.clink(rng(60), 700, 0.2, 0.3) * 0.7, 57.95, -0.2)
    B.add(G.creak(0.6, rng(61), 300, 500, G.SMALLMETAL, rough=0.06) * 0.5, 60.3, -0.3)
    B.add(G.clink(rng(62), 1300, 0.3, 0.6) * 0.8, 60.92, -0.3)
    # Marsh: a quick shake swish
    B.add(G.whoosh(0.3, rng(63), 0.12, 600, 3000) * 0.3, 62.93, 0.0)
    # drawer: wooden slide + stop
    B.add(G.creak(DRAWER_D, rng(64), 35, 60, G.WOOD, rough=0.3, noise=0.12) * 0.45, 64.4, -0.1)
    tl = tt(0.25); B.add(lp(rng(65).standard_normal(len(tl)), 600) * np.exp(-tl / 0.025) * 0.9, 65.5, -0.1)
    return B.x
DRAWER_D = 1.1

# ---------------------------------------------------------------- mix
def duck(voice, depth_db=-5.5):
    """music gain curve: down by depth while words are spoken (word list from voice/words.json)"""
    W = json.load(open(os.path.join(HERE, "..", "voice", "words.json")))
    g = np.zeros(N)
    for w in W: g[ns(max(0, w["s"] - 0.08)):ns(min(DUR, w["e"] + 0.15))] = 1
    k = ns(0.12)
    g = np.convolve(g, np.ones(k) / k, mode="same")
    return dbg(depth_db * g)

def limiter(x, ceil_db=-1.6):
    c = dbg(ceil_db)
    peak = np.abs(x).max(axis=0)
    gain = np.minimum(1.0, c / np.maximum(peak, 1e-9))
    k = ns(0.004)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    gain = uniform_filter1d(minimum_filter1d(gain, k * 2), k)
    return x * gain[None, :]

def main():
    v, sr = read_wav(os.path.join(HERE, "..", "voice", "voice.wav"))
    assert sr == SR
    voice = np.zeros((2, N)); place(voice, v[0][:N], 0.0)
    m = music(); s = sfx()
    ir = make_ir(1.3, 5)
    m = 0.82 * m + 0.18 * convolve_st(m, ir)[:, :N]
    s = 0.88 * s + 0.12 * convolve_st(s, ir)[:, :N]
    # house reference levels: voice -16, music bed -26, sfx -27 LUFS; then the series' standard offsets
    vI = integrated(voice); voice *= dbg(-16 - vI)
    m *= dbg(-24 - integrated(m) + 3.0); s *= dbg(-27 - integrated(s) - 6.0)
    m *= duck(voice)[None, :]
    mix = voice + m + s
    mix *= dbg(-14.5 - integrated(mix))
    mix = limiter(mix)
    write_wav(os.path.join(HERE, "mix.wav"), mix)
    for n_, x in (("voice", voice), ("music", m), ("sfx", s)): write_wav(os.path.join(HERE, f"stem_{n_}.wav"), x)
    print("mix", round(integrated(mix), 2), "LUFS, TP", round(true_peak(mix), 2), "dBTP; voice", round(integrated(voice), 1),
          "music", round(integrated(m), 1), "sfx", round(integrated(s), 1), "len", mix.shape[1] / SR)

if __name__ == "__main__":
    main()
