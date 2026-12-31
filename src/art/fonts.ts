import rammetto from "../fonts/rammetto.woff2?inline";
import g6 from "../fonts/grandstander-latin-600-normal.woff2?inline";
import g8 from "../fonts/grandstander-latin-800-normal.woff2?inline";
import { BODY, DISPLAY } from "./ink.ts";
/** Loads the two typefaces before anything is drawn: signs are baked into the pictures. */
export async function loadFonts(): Promise<void> {
  const faces = [new FontFace(DISPLAY, `url(${rammetto})`), new FontFace(BODY, `url(${g6})`, { weight: "600" }), new FontFace(BODY, `url(${g8})`, { weight: "800" })];
  for (const f of await Promise.all(faces.map((face) => face.load()))) document.fonts.add(f);
}
