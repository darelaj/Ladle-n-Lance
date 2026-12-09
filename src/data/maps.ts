// Legend: # void, . floor, ~ water, = slick, , dirty, W well, P party spawn, E enemy spawn.
export type MapDef = { size: number; rows: string[]; props?: { kind: 'bucket' | 'barrel'; x: number; y: number }[] };

export const MAPS: Record<string, MapDef> = {
  alley7: {
    size: 7,
    rows: [
      '##.....',
      '#P..~~.',
      '.P..~..',
      '..#.=.E',
      '.,..==E',
      '..W..#.',
      '.....##',
    ],
    props: [
      { kind: 'barrel', x: 3, y: 1 },
      { kind: 'bucket', x: 3, y: 2 },
    ],
  },
  yard9: {
    size: 9,
    rows: [
      '#.......#',
      '.P...#..E',
      '.P..~~~.E',
      '..#.~=~..',
      '...,=W=..',
      '.#..~~~#.',
      '..P.....E',
      '.......#.',
      '#.......#',
    ],
  },
  bossHall11: {
    size: 11,
    rows: [
      '##.......##',
      '#.........#',
      '.P.~~.~~..E',
      '.P.~~.~~.E.',
      '...==.==..E',
      '..#..W..#..',
      '.P.==.==...',
      '.P.~~.~~.E.',
      '..........E',
      '#.........#',
      '##.......##',
    ],
  },
};
