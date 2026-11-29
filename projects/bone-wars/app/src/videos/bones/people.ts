// The cast of "The Fossil Feud": our own two leads and their extras.
import { Outfit, INK } from "./toon";
/** Edward Cope: tall, wild dark hair, full bushy beard, rust-brown field coat */
export const COPE: Outfit = { jacket: "#9a5a32", pants: "#4a3a34", boots: "#3b2a22", hat: "hair", hair: "#3a2418", beard: "#3a2418", skin: "#f5d2b0", buttons: "#e2c27a" };
/** Othniel Marsh: stout, bald crown, grey side whiskers and moustache, dark green frock coat */
export const MARSH: Outfit = { jacket: "#35584a", pants: "#2e3236", boots: INK, hat: null, chops: "#8f8478", moustache: "#8f8478", skin: "#f2c9a6", buttons: "#d9c27a", build: "stout" };
/** Cope late in life (the bequest): same man, greyer */
export const COPE_OLD: Outfit = { ...COPE, hair: "#8a8580", beard: "#9a958e" };
/** dig crews: shirts, braces, felt hats */
export const WORKERS: Outfit[] = [
  { jacket: "#c7d2dc", pants: "#4a5466", boots: "#3b2a22", hat: "cap", cap: "#7a5a3a", skin: "#e9c29c" },
  { jacket: "#d9b98a", pants: "#3e4a5a", boots: "#3b2a22", hat: "cap", cap: "#5a4a3a", skin: "#c99067", moustache: "#2a201a" },
  { jacket: "#a8b7a0", pants: "#4a3a34", boots: "#3b2a22", hat: "cap", cap: "#8a6a3a", skin: "#f5c9a0" },
  { jacket: "#d6a08a", pants: "#3b3f52", boots: "#3b2a22", hat: "cap", cap: "#4a4a4a", skin: "#ecd0b6", moustache: "#4a3426" },
];
/** gentlemen of the academy (the laughing crowd) */
export const GENTS: Outfit[] = [
  { jacket: "#2f3a52", pants: "#2e3236", boots: INK, hat: "tophat", skin: "#f5c9a0", moustache: "#4a3426" },
  { jacket: "#4a2f3a", pants: "#2e3236", boots: INK, hat: "tophat", skin: "#ffe2c2" },
  { jacket: "#3a4a3a", pants: "#2e3236", boots: INK, hat: "hair", hair: "#6a5a4a", skin: "#ecd0b6", chops: "#6a5a4a" },
  { jacket: "#5a4a32", pants: "#2e3236", boots: INK, hat: "tophat", skin: "#c99067" },
];
/** the two kids of the puzzle analogy */
export const KID_A: Outfit = { jacket: "#e2453c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#3a2418", build: "kid" };
export const KID_B: Outfit = { jacket: "#3f8fd0", pants: "#4a3a34", boots: "#f4f1ea", hat: "cap", cap: "#f0b54a", build: "kid", skin: "#c99067" };
/** museum scientists of the 1970s */
export const SCI: Outfit[] = [
  { jacket: "#f1efe6", pants: "#5a6a8a", boots: "#3b2a22", hat: "hair", hair: "#c48a3a", skin: "#f5c9a0" },
  { jacket: "#f1efe6", pants: "#6a4a3a", boots: "#3b2a22", hat: "hair", hair: "#2a201a", skin: "#c99067", moustache: "#2a201a" },
];
