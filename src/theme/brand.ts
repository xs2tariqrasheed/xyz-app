/**
 * Brand mark colors.
 *
 * The hex XYZ logo is drawn in two inks: the mark (hexagon frame, letterforms
 * and the strapline band) and the paper inside the frame. On a light surface it
 * is near-black on white, as in the master artwork; on the navy header and the
 * drawer it inverts to white on navy (see `XyzLogo`'s `tone`).
 */
export const brand = {
  /** Hexagon frame, letterforms and strapline band on a light surface. */
  logoMark: '#231F20',
  /** Inside of the frame, and the strapline type, on a light surface. */
  logoPaper: '#FFFFFF',
} as const;

export type Brand = typeof brand;
