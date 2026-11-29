// The avatar the maker builds: the Realistic body (realistic.js), its one body. (The MakeHuman Male and Female
// bodies it began with were retired in 0.1.38; the git history has them, up to commit bfae62064.)
import { REALISTIC } from "./looks.js";
import { createRealistic, realisticChoices } from "./realistic.js";

/**
 * The avatar for `look` (a checked look, looks.js) as a standing figure (figure.js standFigure): { object, root,
 * bones, meshes, dispose, avatar (the look filled in), kit }. Rejects if the kit's body can't be loaded.
 */
export function createAvatar(look = {}) {
  return createRealistic({ ...look, body: REALISTIC });
}

/** What the kit has for the body: what the maker's controls offer. */
export function avatarChoices() {
  return realisticChoices();
}
