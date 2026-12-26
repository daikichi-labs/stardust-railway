// Common engraved symbols. They inherit their ink colour from their surface.
const Pict = (() => {
  const drawings={
    pause:'<path d="M8 5v14M16 5v14" stroke-width="3.6"/>',
    resume:'<path d="m6 4 13 8-13 8Z" stroke="none" fill="currentColor"/>',
    film:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 4v16m12-16v16M2 9h4m12 0h4M2 15h4m12 0h4M10 9l5 3-5 3Z"/>',
    sound:'<path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M15.7 8.2Q19 12 15.7 15.8M18.5 5.1q6 6.9 0 13.8"/>',
    silent:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5"/>',
    expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    contract:'<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
    help:'<path d="M7.6 8a4.3 4.3 0 0 1 8.6 0c0 3.5-4.2 3.7-4.2 6.5"/><circle cx="12" cy="19" r=".8" fill="currentColor"/>',
    home:'<path d="M2.5 11 12 3l9.5 8M5 10v10h5v-6h4v6h5V10"/>',
    ticket:'<g transform="rotate(-12 12 12)"><path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4Z"/><path d="M15.5 5.5v2m0 3v2m0 3v3M5.5 9h6m-6 3h4m-4 3h5"/></g>',
    book:'<path d="M12 6c-3-2.3-6-2.6-10-1.7v14c3.4-1 6.7-.8 10 1.4 3.3-2.2 6.6-2.4 10-1.4v-14c-4-.9-7-.6-10 1.7Zm0 0v13.7"/>',
    undo:'<path d="M8 4 3 9l5 5M3 9h11.5a5.5 5.5 0 0 1 0 11H10"/>',
    reset:'<path d="M4 4v6h6m-6 0a8.5 8.5 0 1 1 1.6 7.6"/>',
    lamp:'<path d="M8.8 16c0-3.1-3.6-4-3.6-8.1a6.8 6.8 0 0 1 13.6 0c0 4.1-3.6 5-3.6 8.1Z M9 19h6M11 22h2M10 8.5l2 2 2-2m-2 2V16"/>',
    right:'<path d="m9 5 7 7-7 7"/>', left:'<path d="m15 5-7 7 7 7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
    unlock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0m-4 7v3"/>',
    arrow:'<path d="M3 12h18M15 6l6 6-6 6"/>',
    chain:'<path d="M10 13.4a4 4 0 0 0 5.7.1l4-4a4 4 0 0 0-5.7-5.7L12 6M14 10.5a4 4 0 0 0-5.8 0l-4 4a4 4 0 0 0 5.7 5.7l2-2.2"/>',
    camera:'<path d="M3.5 7h4l1.9-3h5.2l1.9 3h4a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-10A1.5 1.5 0 0 1 3.5 7Z"/><circle cx="12" cy="13" r="4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    heart:'<path fill="currentColor" stroke="none" d="M12 21C10 19 1 13.5 1 7.8 1 2 8 0 12 5.3 16 0 23 2 23 7.8 23 13.5 14 19 12 21Z"/>',
    fast:'<path d="m4 6 8 6-8 6zm9 0 8 6-8 6z" fill="currentColor"/>',
    moon:'<path d="M18 16A10 10 0 0 1 8 3a9.5 9.5 0 1 0 12.8 12.6Z" fill="currentColor"/><path d="m17 3 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" stroke="none" fill="currentColor"/>',
    paw:'<g stroke="none" fill="currentColor"><ellipse cx="5.2" cy="10" rx="2.5" ry="3.4" transform="rotate(-25 5.2 10)"/><ellipse cx="9.4" cy="5.6" rx="2.35" ry="3.3" transform="rotate(-8 9.4 5.6)"/><ellipse cx="15" cy="5.6" rx="2.35" ry="3.3" transform="rotate(9 15 5.6)"/><ellipse cx="19.3" cy="10.3" rx="2.5" ry="3.4" transform="rotate(24 19.3 10.3)"/><path d="M5 18c0-2.6 4.7-7.3 7.1-7.3 2.5 0 7 4.8 7 7.3 0 4-4.5 2.6-7 2.6-2.2 0-7 1.4-7-2.6Z"/></g>',
    train:'<path d="M5 15v-10c0-3 14-3 14 0v10q0 2-2 2H7q-2 0-2-2ZM5 6h14M5 11h14M12 6v5M8 17l-4 5m12-5 4 5m-14-2h12"/><circle cx="8.2" cy="14.2" r=".7" fill="currentColor"/><circle cx="15.8" cy="14.2" r=".7" fill="currentColor"/>',
    sparkle:'<path fill="currentColor" stroke="none" d="M12 0Q13 11 23.5 12 13 13 12 24 11 13 .5 12 11 11 12 0Z"/>',
    star:'<path stroke="currentColor" fill="currentColor" d="m12 2 3.1 6.45 7.15 1-5.1 5.1 1.2 7.05-6.35-3.32-6.35 3.32 1.2-7.05-5.1-5.1 7.15-1Z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M10 11h2v6m-2 0h4"/><circle cx="12" cy="7" r=".4" fill="currentColor"/>'
  };
  function icon(id,cls=''){
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${drawings[id]||''}</svg>`;
  }
  function stamp(id='wing'){
    const wing='<path d="M100 21C69 28 64 8 14 17c24 .5 42 21 86 10M100 31C74 38 54 24 31 25c22 4 42 19 69 11M101 38c-17 6-32-1-49-2 18 6 31 14 52 6"/>';
    return `<svg viewBox="0 0 260 72" role="presentation" fill="currentColor">
      <g>${wing}</g><g transform="translate(260 0) scale(-1 1)">${wing}</g>
      <g transform="translate(130 32)" fill="none" stroke="currentColor">
        <circle r="29" stroke-width="1.2"/><circle r="25" stroke-width="2"/>
        <path d="M-19 12q6 6 15 6M19 12q-6 6-15 6M0 30v5"/>
      </g>
      <g transform="translate(117 17) scale(1.08)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85">${drawings.train}</g>
      <path d="m130 59 3 5-3 7-3-7Z M9 9l1.4 4.6L15 15l-4.6 1.4L9 21l-1.4-4.6L3 15l4.6-1.4Z M251 9l1.4 4.6L257 15l-4.6 1.4L251 21l-1.4-4.6L245 15l4.6-1.4Z"/>
    </svg>`;
  }
  function corners(){
    const a=`<svg viewBox="0 0 90 90" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M0 84V28Q28 28 28 0h56M6 48V34C20 33 33 20 34 6h14M0 16V0h16"/><path fill="currentColor" stroke="none" d="M9 1Q9 8 17 9 9 10 9 17 8 10 1 9 8 8 9 1Z M25 18Q26 24 32 25 26 26 25 32 24 26 18 25 24 24 25 18Z"/><path d="m0 76 3 4-3 4-3-4Zm76-76 4 3 4-3-4-3Z" fill="currentColor"/></svg>`;
    return a.repeat(4);
  }
  function fare(label,end='right',start='train'){
    return `<svg class="paper" viewBox="0 0 340 74" preserveAspectRatio="none" aria-hidden="true">
      <path d="M10 2H330Q331 10 338 10V29Q325 37 338 45V64Q331 64 330 72H10Q10 65 2 64V45Q15 37 2 29V10Q9 9 10 2Z" stroke="#ffde8d" fill="url(#parchment)" stroke-width="2"/>
      <g fill="none" stroke="#aa6d26"><path d="M15 7H325Q326 14 333 15V26Q319 37 333 48V59Q326 60 325 67H15Q14 60 7 59V48Q21 37 7 26V15Q14 14 15 7Z" stroke-width="1.25"/>
      <path d="M66 6v62m218-62v62" stroke-width="1.2" stroke-dasharray="2.8 3.2"/>
      <path d="M70 10h210M70 64h210" opacity=".65"/></g>
    </svg><span class="fareLeft">${icon(start)}</span><span class="fareText">${label}</span><span class="fareRight">${icon(end)}</span>`;
  }
  function star(lit=true){
    return `<svg class="gem ${lit?'lit':''}" viewBox="0 0 50 50" aria-hidden="true"><path fill="${lit?'url(#goldenStar)':'#051a2a'}" stroke="${lit?'#ffe7a5':'#9aa7a9'}" stroke-linejoin="round" stroke-width="2.2" d="M25 3 32 17 48 19.5 36.5 31 39 47 25 39.5 11 47 13.5 31 2 19.5 18 17Z"/>${lit?'<path d="M25 5v21l-7-8Zm0 21 21-6-11 11ZM25 26 12 45l2-14Z" fill="#fff2af"/><path d="m25 26 14 20-14-7Zm-23-6.5L25 26l-7-8Z" fill="#e79432"/>':''}</svg>`;
  }
  function setup(){
    document.body.insertAdjacentHTML('afterbegin',`<svg style="position:absolute;width:0;height:0" aria-hidden="true">
     <defs>
       <linearGradient id="parchment" x1="0" x2="0.16" y1="0" y2="1"><stop stop-color="#fff5cb"/><stop offset=".52" stop-color="#ffdf93"/><stop offset="1" stop-color="#ecac54"/></linearGradient>
       <linearGradient id="goldenStar" x2=".3" y2="1"><stop stop-color="#fff9be"/><stop offset=".36" stop-color="#ffde53"/><stop offset="1" stop-color="#ec8c14"/></linearGradient>
     </defs>
    </svg>`);
    for(const el of document.querySelectorAll('[data-ico]')) el.insertAdjacentHTML('afterbegin',icon(el.dataset.ico));
    document.querySelector('#emblem').innerHTML=stamp();
    document.querySelector('#bezel').innerHTML=corners();
  }
  return {icon,star,stamp,fare,corners,setup};
})();
const icon=Pict.icon;
