/** Lightweight photo shape shared with client components */
export type ClientPhoto = {
  id: string;
  src: string;
  thumb: string;
  w: number;
  h: number;
  color: string;
  g?: string | null;
};
