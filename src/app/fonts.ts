import {
  Anton, Archivo, Bricolage_Grotesque, Cormorant, DM_Mono, DM_Serif_Display, Fraunces, Geist, Host_Grotesk, Instrument_Sans,
  Instrument_Serif, JetBrains_Mono, Manrope, Newsreader, Pixelify_Sans, Space_Grotesk, Syne, Unbounded, UnifrakturMaguntia,
} from 'next/font/google';

// The two brand fonts are preloaded. The rest are only offered to people's
// sites, and a browser downloads one only when a page actually uses it.
const host = Host_Grotesk({ subsets: ['latin'], variable: '--font-host', display: 'swap' });
const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', axes: ['wdth'], display: 'swap' });
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap', preload: false });
const syne = Syne({ subsets: ['latin'], variable: '--font-syne', display: 'swap', preload: false });
const unbounded = Unbounded({ subsets: ['latin'], variable: '--font-unbounded', display: 'swap', preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap', preload: false });
const instrument = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument-sans', display: 'swap', preload: false });
const cormorant = Cormorant({ subsets: ['latin'], variable: '--font-cormorant', display: 'swap', preload: false });
const newsreader = Newsreader({ subsets: ['latin'], variable: '--font-newsreader', display: 'swap', preload: false });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap', preload: false });
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['300', '400', '500'], variable: '--font-dm-mono', display: 'swap', preload: false });
const pixelify = Pixelify_Sans({ subsets: ['latin'], variable: '--font-pixelify', display: 'swap', preload: false });
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap', preload: false });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap', preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', display: 'swap', preload: false });
const dmSerif = DM_Serif_Display({ subsets: ['latin'], weight: '400', variable: '--font-dm-serif', display: 'swap', preload: false });
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument-serif', display: 'swap', preload: false });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono', display: 'swap', preload: false });
const blackletter = UnifrakturMaguntia({ subsets: ['latin'], weight: '400', variable: '--font-blackletter', display: 'swap', preload: false });

export const fontVariables = [
  host, archivo, anton, syne, unbounded, bricolage, instrument, cormorant, newsreader, fraunces, dmMono, pixelify,
  geist, manrope, spaceGrotesk, dmSerif, instrumentSerif, jetbrains, blackletter,
].map((f) => f.variable).join(' ');
