/** The songs on the page, with their covers in public/vyne/covers. Colours: shade, body, light. */
export type Song = { title: string; artist: string; cover: string; colours: [string, string, string] };

const rows: [string, string, string, string, string][] = [
  ['I Wanna Be Yours', 'Arctic Monkeys', '#0a1130', '#2f5bea', '#b9d4ff'],
  ['Killswitch Lullaby', 'Flawed Mangoes', '#160d2b', '#7650b4', '#e6c4f2'],
  ['Snowman', 'Sia', '#1f0608', '#c4202e', '#ffb9a6'],
  ['Cornfield Chase', 'Hans Zimmer', '#0a1218', '#4b7389', '#dbe8ee'],
  ['Shogeki', 'Yuko Ando', '#1d1005', '#c07c14', '#ffe08a'],
  ['mosi mosi?', '楽音', '#101014', '#5b5f70', '#eceaf2'],
  ['lovely (with Khalid)', 'Billie Eilish, Khalid', '#17140c', '#8c8260', '#f2ecd6'],
  ['Dandelions', 'Ruth B.', '#121217', '#5d6274', '#e9e8f1'],
];
export const songs: Song[] = rows.map(([title, artist, ...colours], i) => ({ title, artist, cover: `/vyne/covers/${i}.webp`, colours }));

/** What the lyrics scene sings. Our own words: real lyrics belong to their writers. */
export const verses = [
  'Leave the porch light burning low', 'I still know the long way home', 'Turn it up before we go', 'Every road is half a song',
  'Sing the part that you got wrong', 'Nobody minds, just sing along', 'Rain on the window keeping time', 'Your half of the chorus, mine', 'Play it again from the first line',
];
