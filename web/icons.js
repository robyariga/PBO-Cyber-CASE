// Local vector glyphs, all on the same 24px grid.
const paths = {
 gear:'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11M9 4h4v4H9zM14 10h4v4h-4zM6 16h4v4H6z',
 thread:'M3 3h6v6H3zM15 4h6v6h-6zM8 16h6v6H8zM9 6h6M6 9l4 7m8-6-5 6',
 office:'M3 21V4h12v17M15 10h6v11M1 21h22M7 8h1m3 0h.2M7 12h1m3 0h.2M7 21v-5h4v5m7-7h.3m-.3 3h.3',
 board:'M3 5h18v14H3zM8 2v5m8-5v5M7 11h4m-4 4h2m5-3 1.5 1.5L19 10',
 journal:'M5 4a2 2 0 0 1 2-2h13v20H7a2 2 0 0 1-2-2zM5 19a2 2 0 0 1 2-2h13M3 7h4m-4 5h4M11 7h5m-5 4h3',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2.2M12 17h.01',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 shrink:'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
 right:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',next:'m9 5 7 7-7 7',
 close:'M5 5l14 14M5 19 19 5',down:'m6 9 6 6 6-6',
 logs:'M2 5h20v15H2zM6 10l3 2.5L6 15m6 0h5',
 files:'M2 19V5h7l2 3h11v11zM3 11h18',
 network:'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4m-7 4v-4h14v4',
 npc:'M3 4h18v13H9l-5 4v-4H3zM7 10h.1m4.9 0h.1m4.9 0h.1',
 report:'m13 6 3-3 5 5-3 3zM7 12l3-3 5 5-3 3zM11 10l3-3m0 6 3-3M9 14l-7 7M12 21h10',
 check:'m4 12 5 5L20 6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 5 0 0 1 16 0v2',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 eye:'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hide:'M2 2l20 20M6 6l-4 6q5 8 14 6M10 5q6-2 12 7l-3 4m-9-6a3 3 0 0 0 4 4',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6',
 route:'M12 2 3 22l9-5 9 5z',target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5m-11 0h.01',
 compare:'M2 4h8v16H2zm12 0h8v16h-8zM5 9h2m-2 4h2m10-4h2m-2 4h2',
 alert:'M12 3 1.5 21h21zM12 10v4m0 3h.01',
 star:'m12 2 3 6.5L22 10l-5 5 .9 7-5.9-3.6L6 22l1-7-5-5 7-1.5z',
 speed:'m3 5 7 7-7 7m10-14 7 7-7 7',
 signal:'M4 19v-3m5 3v-7m5 7V8m5 11V4',
 save:'M3 3h15l3 3v15H3zM8 3v6h8V3M7 21v-7h10v7',
 keys:'M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
 download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
 bolt:'m14 2-11 12h8l-1 8 11-12h-8z',text:'M3 19 9 4l6 15M5 14h8m3-3h6m-3-3v6',
};
export function icon(name,size=22) {
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>';
}
export function decorate(target=document) {
 target.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon,Number(el.dataset.size)||22)});
}
