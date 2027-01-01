/** Where the installers are. shortcut: each new version's files are pushed there by hand; go back to releases/latest/download once VYNE's build can publish there itself. */
const NEWEST = 'https://github.com/grejlovescode/vyne-releases/raw/main/';
export const PLATFORMS = [
  { id: 'windows', name: 'Windows', menu: 'Windows', file: '.exe', url: `${NEWEST}VYNE-Setup.exe`, icon: 'M3 5.6 10.3 4.6v6.9H3zM11.3 4.45 21 3v8.5h-9.7zM3 12.5h7.3v6.9L3 18.4zM11.3 12.5H21V21l-9.7-1.45z', how: 'Run the installer. If Windows shows a blue warning, click “More info”, then “Run anyway”.' },
  { id: 'android', name: 'Android', menu: 'Android', file: '.apk', url: `${NEWEST}VYNE.apk`, icon: 'M7.5 2h9A1.5 1.5 0 0 1 18 3.5v17a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5v-17A1.5 1.5 0 0 1 7.5 2zM8 5v12.5h8V5zM11 19.2h2v1h-2z', how: 'Open the .apk. Android asks once whether your browser may install apps.' },
  { id: 'iphone', name: 'iPhone', menu: 'iPhone · Sideloadly', file: '.ipa', url: `${NEWEST}VYNE.ipa`, icon: 'M7.5 1.5h9A2.5 2.5 0 0 1 19 4v16a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 20V4a2.5 2.5 0 0 1 2.5-2.5zM7 4.8v14.4a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.8a1 1 0 0 0-1-1h-1.5a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1H8a1 1 0 0 0-1 1z', how: 'Install the .ipa from a computer with Sideloadly or AltStore. They sign it with your own Apple ID. A free one needs renewing every 7 days.' },
] as const;
