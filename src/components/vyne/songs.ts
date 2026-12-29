/** Invented songs, with their covers in public/vyne/covers. Colours: shade, body, light. */
export type Song = { title: string; artist: string; cover: string; colours: [string, string, string] };

const rows: [string, string, string, string, string][] = [
  ['Paper Lanterns', 'Oda Vale', '#051a1f', '#12808a', '#c4efe3'],
  ['Low Tide', 'Marrow & Finch', '#140b28', '#6a3fcc', '#f0aecb'],
  ['Everything You Left in the Kitchen', 'The Quiet Hours', '#1f0c0a', '#c2452c', '#ffc692'],
  ['Neon Orchard', 'Kiva', '#121217', '#5d6274', '#e9e8f1'],
  ['Glass', 'Ines Okoro', '#081811', '#27754f', '#d5e8a6'],
  ['Second Sun', 'Halden', '#210b08', '#cb442b', '#ffc186'],
  ['Slow Motion Rain', 'Tomas Reyne', '#1c0818', '#ad2a6d', '#ffb8a3'],
  ['Velvet Static', 'Night Bureau', '#1e0d0a', '#bd4a30', '#ffcb9b'],
  ['Honey', 'June Adair', '#0b1336', '#315ee2', '#bcd5ff'],
  ['Run the Coast', 'Pale Riders Club', '#131318', '#626678', '#e6e6f0'],
  ['Moth', 'Sable', '#160c2b', '#7044d0', '#eeb2ce'],
  ['Tangerine', 'Lio Marsh', '#0a1232', '#2c5ae0', '#b6d1ff'],
];
export const songs: Song[] = rows.map(([title, artist, ...colours], i) => ({ title, artist, cover: `/vyne/covers/${i}.webp`, colours }));

/** What the lyrics scene sings. */
export const verses = [
  'Leave the porch light burning low', 'I still know the long way home', 'Turn it up before we go', 'Every road is half a song',
  'Sing the part that you got wrong', 'Nobody minds, just sing along', 'Rain on the window keeping time', 'Your half of the chorus, mine', 'Play it again from the first line',
];
