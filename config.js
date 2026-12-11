// Everything personal lives here. Edit, save, refresh.
const CONFIG = {
  name: 'grej',

  // Giant word at the bottom of the page.
  wordmark: 'grej.lol',

  // text = what people see, url = where it goes.
  // A row with no text and no url is left off the page.
  links: [
    { label: 'Discord', text: 'discord.gg/grej',  url: 'https://discord.gg/grej' },
    { label: 'GitHub',  text: 'grejlovescode',    url: 'https://github.com/grejlovescode' },
    { label: 'YouTube', text: '@grejux',          url: 'https://www.youtube.com/@grejux' },
    { label: 'Email',   text: 'grejify@gmail.com', url: 'mailto:grejify@gmail.com' },
  ],

  // The Work section stays hidden while this list is empty.
  projects: [
    {
      title: 'Grej Booster',
      kind:  'Windows app',
      text:  'A free Windows performance toolkit: FPS boosting, optimisation and system tweaks, built for Android emulators that render with OpenGL.',
      url:   'https://grejbooster.site/',
      image: 'shots/grej-booster.webp',
    },
    {
      title: 'Grej Labs',
      kind:  'Web store',
      text:  'My storefront for Free Fire panels: Aimkill, External V6.0, Combinex and a cloth changer with 9,000+ outfits. HWID-locked loaders, instant key delivery after order approval, customer accounts and Discord ticket support.',
      url:   'https://grejlabs.shop/',
      image: 'shots/grej-labs.png',
    },
    {
      title: 'AuthX Linox',
      kind:  'Licensing platform',
      text:  'A licensing and auth backend for desktop apps, CLI tools and SaaS: HWID-bound keys, Ed25519-signed responses, cloud variables and files, webhooks, blacklists and a reseller panel, with C++, C#, Python and PHP SDKs.',
      url:   'https://linoxauth.netlify.app/',
      image: 'shots/linox-auth.webp',
    },
    {
      title: 'GrejLabs Tweaker',
      kind:  'Dear ImGui',
      text:  'A standalone Windows optimiser in C++17, DirectX 11 and Dear ImGui. Reversible tweaks (timer resolution, core parking, priority separation, HPET/MSI), service profiles, a debloater, network diagnostics and automatic restore points, behind a shader-lit UI.',
      url:   'https://github.com/grejlovescode/GrejLabs-Tweaker',
      image: 'shots/tweaker.svg',
    },
    {
      title: 'Veyreon Injector',
      kind:  'Dear ImGui',
      text:  'A modern Windows DLL injector in C++17 with a borderless, per-pixel-transparent DirectComposition UI. Live process picker, multi-DLL queue, stealth mode, config save/load and a session log. Classic LoadLibrary injection, zero idle CPU, no runtime dependencies.',
      url:   'https://github.com/grejlovescode/Veyreon-Injector-Cpp',
      image: 'shots/veyreon.svg',
    },
    {
      title: 'Chronova',
      kind:  'Android',
      text:  'A universal calendar for Android: holidays, religious observances, cultural traditions and historical events from every country in one app. Built in Kotlin with Jetpack Compose and Room, a country explorer, personal events and reminders.',
      url:   'https://github.com/grejlovescode/Chronova-Calendar',
      image: 'shots/chronova.svg',
    },
    // {
    //   title: 'Project name',
    //   kind:  'Dear ImGui',          // or Web UI, Android, Kernel
    //   text:  'One or two sentences on what it does and what you solved.',
    //   url:   'https://github.com/...',
    //   image: 'shots/project.png',   // optional
    // },
  ],
};
