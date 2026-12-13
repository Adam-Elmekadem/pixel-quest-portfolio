/**
 * Where the 10 design treasures are hidden. Keys are hub/level/interior ids,
 * values are design piece ids from designs.json (treasure: true).
 */
export const TREASURE_SPOTS: Record<string, string[]> = {
  hub: ['flowy-04', 'flowy-08', 'art-anime-rooftop-sunset'],
  home: ['kit-rma-brown', 'kit-barca-green-yellow'],
  experience: ['kit-rma-light-blue', 'poster-bayern-next-match'],
  skills: ['poster-clasico-matchday', 'poster-bayern-starting-xi'],
  gallery: ['art-cinematic-ikon'],
};
