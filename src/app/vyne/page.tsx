import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { DOWNLOADS } from '@/components/vyne/downloads';
import { Motion } from '@/components/vyne/Motion';
import { Opening } from '@/components/vyne/Opening';
import '@/components/vyne/vyne.css';

const description = 'YouTube Music, SoundCloud and your own files in one player for Windows and Android. Its colours and motion come from the song that’s playing.';
export const metadata: Metadata = {
  title: { absolute: 'VYNE: one player for everything you listen to' },
  description,
  alternates: { canonical: '/vyne' },
  icons: { icon: '/vyne/icon.svg' },
  openGraph: { title: 'VYNE', description, url: '/vyne', type: 'website', images: [{ url: '/vyne/cover.jpg', width: 1200, height: 630, alt: 'The VYNE logo with album covers around it' }] },
};
export const viewport: Viewport = { themeColor: '#101013' };

const V = 'M116 156C178 156 204 236 256 368C308 236 334 156 396 156';
const PLAY = 'M7 4.5v15l13-7.5z';
const SERVICES = ['Spotify', 'Apple Music', 'Deezer', 'YouTube', 'SoundCloud', 'Yandex Music'];

/** A headline whose words arrive one after another. */
const Words = ({ children }: { children: string }) => children.split(' ').map((w, i) => <span key={i}><span className="w" style={{ '--i': i } as CSSProperties}>{w}</span> </span>);
const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PLAY} /></svg>;

const PLATFORMS = [
  { name: 'Windows', url: DOWNLOADS.windows, how: 'Run the installer. If Windows shows a blue warning, click “More info”, then “Run anyway”.' },
  { name: 'Android', url: DOWNLOADS.android, how: 'Open the .apk. Android asks once whether your browser may install apps.' },
];

export default function Page() {
  return (
    <div className="vyne" id="top">
      <Opening />
      <Motion />
      <canvas className="sea" width={192} height={120} aria-hidden="true" />
      <header className="top">
        <a className="mark" href="#top" aria-label="VYNE, to the top"><svg viewBox="96 130 320 262" aria-hidden="true"><path className="stroke" d={V} /></svg>VYNE</a>
        <nav aria-label="VYNE"><a href="#app">Watch</a><a href="#features">Features</a><a className="btn" href="#download">Get VYNE</a></nav>
      </header>

      <main>
        <section className="hero">
          <h1><Words>One player for everything you listen to</Words></h1>
          <p>YouTube Music, SoundCloud and your own files, side by side. The whole app takes on the colours of the song that’s playing.</p>
          <div className="go"><a className="btn big" href="#download">Get VYNE</a><a className="btn big soft" href="#app">Watch it play</a></div>
          <div className="wheel" role="group" aria-label="Album covers. Drag to turn." />
          <p className="now" />
        </section>

        {/* Scrolling pulls scattered covers together until they become the logo. */}
        <section className="gather" data-song="0" aria-label="From everywhere to one place">
          <div className="pin">
            <div className="bits" aria-hidden="true" />
            <i className="wave" aria-hidden="true" />
            <svg className="logo" viewBox="96 130 320 262" aria-hidden="true"><path className="stroke" pathLength="1" d={V} /></svg>
            <h2 className="first">Your music is everywhere</h2>
            <h2 className="then">VYNE puts it in one place</h2>
          </div>
        </section>

        <section className="stage" id="app">
          <div className="say"><h2 data-say><Words>Every song repaints it</Words></h2><p>This is VYNE, recorded as it plays. This page takes its colours from the same songs.</p></div>
          <div className="window">
            <video muted loop playsInline preload="none" aria-label="VYNE playing songs while its colours change with each one">
              <source src="/vyne/phone.mp4" type="video/mp4" media="(max-width: 700px)" />
              <source src="/vyne/desktop.mp4" type="video/mp4" />
            </video>
            <button type="button" aria-label="Play the video"><PlayIcon /></button>
          </div>
        </section>

        <div className="band" aria-hidden="true"><p>slow it down speed it up slow it down</p><p>shape the sound sing along shape the sound</p></div>

        <div id="features">
          <section className="pair" data-song="3">
            <div className="say"><h2 data-say><Words>If one place won’t play a song, VYNE finds it in another</Words></h2><p>One search covers YouTube Music, YouTube and SoundCloud. When a source refuses, the same song is looked up elsewhere and carries on.</p></div>
            <div className="find" aria-hidden="true"><div className="ask"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg><b /></div><div className="hits" /></div>
          </section>
          <section className="pair other" data-song="1">
            <div className="say"><h2 data-say><Words>Lyrics that keep time</Words></h2><p>Words light up as they’re sung. Click any line in the app to jump to that moment.</p></div>
            <div className="words" aria-hidden="true"><div /></div>
          </section>
          <section className="pair full" data-song="4">
            <div className="say"><h2 data-say><Words>Pull the sound into shape</Words></h2><p>Ten bands, speed, reverb, a sleep timer and one-tap presets. Press play, then drag the curve.</p></div>
            <div className="sound">
              <div className="tools"><button type="button" className="play" aria-label="Play the sample"><PlayIcon /></button><div className="presets" role="group" aria-label="Presets" /></div>
              <div className="eq"><canvas aria-hidden="true" /></div>
            </div>
          </section>
          <section className="pair" data-song="6">
            <div className="say"><h2 data-say><Words>Bring your playlists with you</Words></h2><p>Paste a link from any of these six services. VYNE reads the list and finds each song.</p></div>
            <div className="bring"><canvas aria-hidden="true" /><ul>{SERVICES.map((s) => <li key={s}>{s}</li>)}</ul><div className="list" aria-hidden="true" /></div>
          </section>
          <section className="pair other" data-song="5">
            <div className="say"><h2 data-say><Words>Your friends see it. Your lock screen does too.</Words></h2><p>VYNE shows your song on Discord from Windows and Android. On the phone it keeps playing with the screen off, with controls where you expect them.</p></div>
            <div className="both" aria-hidden="true">
              <div className="disc"><small>Listening to VYNE</small><div data-slot /><div className="run"><i /></div></div>
              <div className="phone"><time /><div className="lock"><div data-slot /><div className="run"><i /></div>
                <div className="keys"><svg viewBox="0 0 24 24"><path d="M18 5v14L8 12zM6 5v14" /></svg><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" /></svg><svg viewBox="0 0 24 24"><path d="M6 5v14l10-7zM18 5v14" /></svg></div></div></div>
            </div>
          </section>
          <section className="tiny" data-song="0">
            <h2 data-say><Words>Small enough for an old PC</Words></h2>
            <dl><div><dt>Windows installer</dt><dd>4 MB</dd></div><div><dt>Space once installed</dt><dd>10 MB</dd></div><div><dt>Memory while playing, about</dt><dd>225 MB</dd></div></dl>
            <p>Light mode turns every animation off to save battery. Your own files, likes and playlists are stored on your device.</p>
          </section>
        </div>

        <section className="get" id="download" data-song="2">
          <svg className="vee" viewBox="96 130 320 262" aria-hidden="true"><path className="stroke" pathLength="1" d={V} /></svg>
          <h2 data-say><Words>Get VYNE</Words></h2>
          <div className="kinds">
            {PLATFORMS.map((p) => (
              <div key={p.name}>
                <h3>{p.name}</h3>
                <p>{p.url ? p.how : `The ${p.name} download will be here soon.`}</p>
                {p.url ? <a className="btn big" href={p.url}>Download for {p.name}</a> : <span className="soon">Coming soon</span>}
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <p>Made by <Link href="/">GREJ</Link></p>
        <nav aria-label="Footer"><a href="https://discord.com/users/1268142845785800707">Discord</a><a href="https://www.instagram.com/grejisafk/">Instagram</a><a href="https://guns.lol/grej">guns.lol</a></nav>
        <p className="legal">VYNE isn’t made or approved by YouTube, SoundCloud or the other services named here. It plays their music without their official players, which their terms may not allow. Lyrics come from LRCLIB. Songs, covers and names belong to their owners. © 2026 GREJ. All rights reserved.</p>
      </footer>
    </div>
  );
}
