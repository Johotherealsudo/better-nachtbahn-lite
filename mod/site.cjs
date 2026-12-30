// What the mod does inside the SoundCloud website: read its lists and its player, press its buttons. No key and no login of SoundCloud is touched.
// Everything here is text that runs in the website, which stays unseen behind the mod's own music page.
const HELP = `if(!window.__nbs){const q=(x,e=document)=>e&&e.querySelector(x),t=e=>e?(e.textContent||'').replace(/\\s+/g,' ').trim():'',own=e=>e?[...e.childNodes].filter(n=>n.nodeType==3).map(n=>n.data).join(' ').replace(/\\s+/g,' ').trim()||t(e):'',href=e=>{const h=e&&e.getAttribute('href')||'';return h[0]=='/'&&h[1]!='/'?h.split('?')[0]:''},
 img=e=>{for(const s of e?e.querySelectorAll('[style*="background-image"]'):[]){const m=/url\\("?([^")]+)/.exec(s.style.backgroundImage);if(m)return m[1]}return ''},
 clock=x=>{const m=/(-?)((?:\\d+:)?\\d{1,2}:\\d{2})\\s*$/.exec(x||'');return m?{left:!!m[1],s:m[2].split(':').reduce((a,b)=>a*60+ +b,0)}:null};
 window.__nbs={q,t,own,href,img,clock,n:0,on:(e,s)=>!!q(s+'.sc-button-selected',e),num:e=>e.dataset.nbi=e.dataset.nbi||++window.__nbs.n}}const S=__nbs,{q,t}=S;`;
const run = body => `(()=>{${HELP}${body}})()`;
exports.PLAYER =
  run(`const s=navigator.mediaSession,m=s&&s.metadata,b=q('.playControls__play'),link=q('.playbackSoundBadge__titleLink'),title=m&&m.title||link&&link.getAttribute('title')||'',
 a=S.clock(t(q('.playbackTimeline__timePassed'))),d=S.clock(t(q('.playbackTimeline__duration'))),pos=a?a.s:0,has=(x,c)=>!!(q(x)&&q(x).classList.contains(c)),r=q('.repeatControl');
 return{title,artist:m&&m.artist||q('.playbackSoundBadge__lightLink')?.getAttribute('title')||'',cover:m&&m.artwork&&m.artwork.length?m.artwork[m.artwork.length-1].src:S.img(q('.playbackSoundBadge')),
 paused:b?!b.classList.contains('playing'):s?.playbackState!='playing',href:S.href(link),pos,dur:d?d.left?pos+d.s:d.s:0,liked:has('.playbackSoundBadge .sc-button-like','sc-button-selected'),shuffle:has('.shuffleControl','m-shuffling'),
 repeat:r?r.classList.contains('m-one')?'one':r.classList.contains('m-all')?'all':'':'',user:q('.header__loginMenu')?false:q('.header')&&q('#content')?.firstElementChild?true:null}`);
// the songs, playlists and artists the website shows right now, in its order
exports.LIST =
  run(`const c=q('#content'),first=c&&c.firstElementChild,late=S.go&&performance.now()-S.go.at<2500;if(!c||S.go&&late&&(S.go.old===first||S.go.path!=location.pathname+location.search))return{loading:true,items:[]};
 const items=[];for(const e of c.querySelectorAll('.sound,.playableTile,.trackItem,.userItem,.userBadgeListItem')){if(e.parentElement.closest('.sound,.playableTile')||e.closest('.fullHero'))continue;
 let kind='track',a,by,info='',group='';
 if(e.classList.contains('userItem')){kind='artist';a=q('.userItem__title a',e);info=t(q('.sc-ministats-followers [aria-hidden]',e))}
 else if(e.classList.contains('userBadgeListItem')){kind='artist';a=q('.userBadgeListItem__heading',e);info=t(q('.sc-ministats-followers [aria-hidden]',e))}
 else if(e.classList.contains('trackItem')){a=q('.trackItem__trackTitle',e);by=q('.trackItem__username',e);info=t(q('.trackItem__playCount',e))}
 else if(e.classList.contains('playableTile')){a=q('.playableTile__mainHeading',e)||q('.playableTile__heading',e);by=q('.playableTile__usernameHeading',e);group=t(q('.mixedSelectionModule__titleText',e.closest('.mixedModularHome__item')))}
 else{a=q('.soundTitle__title',e);by=q('.soundTitle__username',e);info=[...e.querySelectorAll('.soundStats [title]')].map(x=>x.title).find(x=>/play/i.test(x))||''}
 const href=S.href(a)||S.href(q('a.playableTile__artworkLink,a.sound__coverArt',e));if(!a||!href)continue;if(kind=='track'&&/^\\/[^/]+\\/sets\\//.test(href))kind='list';else if(kind=='track'&&/^\\/[^/]+$/.test(href))kind='artist';
 S.num(e);const u=by&&(by.matches('a')?by:q('a',by));items.push({id:+e.dataset.nbi,kind,title:t(a),href,artist:by?t(u||by):'',by:S.href(u),cover:S.img(e),info,group,on:S.on(e,kind=='artist'?'.sc-button-follow':'.sc-button-like')});if(items.length>=300)break}
 const h=q('.fullHero',c),p=q('.profileHeader',c),top=h?{title:t(q('.soundTitle__title,h1,h2',h)),sub:S.own(q('.soundTitle__username a',h))||(location.pathname.includes('-stations:')?'Station':''),by:S.href(q('.soundTitle__username a',h)),cover:S.img(q('.fullHero__artwork',h)),info:t(q('.genericTrackCount__title',h)),play:!!q('.playButton',h),on:S.on(q('.listenEngagement',c),'.sc-button-like')}:p?{title:S.own(q('.profileHeaderInfo__userName',p)),sub:[...p.querySelectorAll('.profileHeaderInfo__additional')].filter(e=>!q('.creatorBadge',e)).map(t)[0]||'',cover:S.img(q('.profileHeaderInfo__avatar',p)),artist:true,on:S.on(c,'.userInfoBar__buttons .sc-button-follow')}:null;
 if(h&&/^\\/[^/]+\\/[^/]+$/.test(location.pathname)){top.song=true;top.stats=[...c.querySelectorAll('.listenEngagement__stats li')].map(e=>e.title).filter(Boolean);top.about=(q('.truncatedAudioInfo__content',c)?.innerText||'').trim().slice(0,1500);top.reposted=S.on(q('.listenEngagement',c),'.sc-button-repost');
 top.said=[...c.querySelectorAll('.commentItem')].slice(0,300).map(e=>({id:+S.num(e),who:t(q('.commentItem__usernameLink',e)),by:S.href(q('.commentItem__usernameLink',e)),at:t(q('.commentItem__timestampLink',e)),text:t(q('.commentItem__body',e)),when:t(q('time [aria-hidden]',e)),cover:S.img(e)}))}
 return{path:location.pathname+location.search,top,items,loading:!items.length&&!!S.go&&performance.now()-S.go.at<7000}`);
// addresses inside SoundCloud the page may ask for
exports.path = p => (typeof p == 'string' && p.length < 400 && /^\/(?!\/)[\w\-.~%/?=&+:]*$/.test(p) ? p : null);
// moves inside the website without loading it anew, so the song plays on
exports.go = p =>
  run(
    `const c=q('#content'),path=${JSON.stringify(p)};if(!c)return false;if(location.pathname+location.search==path){S.go=null;return true}S.go={at:performance.now(),old:c.firstElementChild,path};const a=document.createElement('a');a.href=path;(q('#app')||document.body).append(a);a.click();a.remove();return true`,
  );
// down in steps, because a cover is loaded only when its song has been in view
exports.more = run(
  `if(S.down)return false;S.down=true;return(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),end=document.documentElement.scrollHeight;for(let y=Math.max(0,scrollY-600);y<end;y+=900){scrollTo(0,y);await w(120)}scrollTo(0,end);S.down=false;return true})()`,
);
exports.play = id => run(`const e=q('[data-nbi="${id | 0}"]'),b=e&&q('.playButton',e);if(!b)return false;b.click();return true`);
exports.playTop = run(`const b=q('#content .fullHero .playButton');if(!b)return false;b.click();return true`);
const KEYS = {
  next: '.playControls__next',
  prev: '.playControls__prev',
  play: '.playControls__play',
  like: '.playbackSoundBadge .sc-button-like',
  shuffle: '.shuffleControl',
  repeat: '.repeatControl',
};
exports.press = n => (Object.hasOwn(KEYS, n) ? run(`const b=q('${KEYS[n]}');if(!b)return false;b.click();return true`) : null);
exports.seek = k =>
  run(
    `const w=q('.playbackTimeline__progressWrapper');if(!w)return false;const r=w.getBoundingClientRect(),o={bubbles:true,cancelable:true,view:window,button:0,clientX:r.left+r.width*${Math.min(1, Math.max(0, +k || 0))},clientY:r.top+r.height/2};for(const [e,n] of [[w,'mousedown'],[document,'mousemove'],[document,'mouseup']])e.dispatchEvent(new MouseEvent(n,{...o,buttons:n=='mouseup'?0:1}));return true`,
  );
// the buttons of one song, playlist or artist: id from the list, 0 is the one the page is about. Some are in the "More" menu only.
const ACTS = {
  like: '.sc-button-like',
  repost: '.sc-button-repost',
  follow: '.sc-button-follow',
  queue: '.addToNextUp',
  playlist: '.sc-button-addtoset',
  station: '.sc-button-startstation',
};
exports.act = (id, what) =>
  Object.hasOwn(ACTS, what)
    ? run(`return(async()=>{const id=${id | 0},sel='${ACTS[what]}',w=ms=>new Promise(r=>setTimeout(r,ms)),e=id?q('[data-nbi="'+id+'"]'):q('.listenEngagement')||q('.userInfoBar__buttons');if(!e)return false;
 for(const n of ['mouseover','mouseenter','mousemove'])e.dispatchEvent(new MouseEvent(n,{bubbles:n!='mouseenter',view:window}));await w(60);let b=q(sel,e),more=null;
 if(!b){more=q('.sc-button-more',e);if(!more)return false;more.click();for(let i=0;i<12&&!(b=q('.moreActions '+sel));i++)await w(60)}
 const was=location.href;if(!b){more.click();return false}b.click();
 if('${what}'=='repost'){await w(250);const d=document.getElementById(b.getAttribute('aria-owns')||'-');[...d?.querySelectorAll('button')||[]].find(x=>/^(remove )?repost$|^unrepost$/i.test(t(x)))?.click()}
 if('${what}'=='station'){for(let i=0;i<40&&location.href==was;i++)await w(80);return location.href==was?false:{path:location.pathname}}
 return true})()`)
    : null;
// a comment's time plays the song from there
exports.said = id =>
  run(`const b=q('[data-nbi="${id | 0}"] .commentItem__timestampLink');if(!b)return false;b.click();return true`);
// "Next up": the website draws only the songs in view, so its panel is made tall
const PANEL = `const p=q('.queue'),k=q('.playbackSoundBadge__showQueue')||q('.playbackSoundBadge__queueCircle'),R=document.documentElement;`;
exports.QUEUE =
  run(`${PANEL}if(!p)return{path:'queue',top:null,items:[]};if(!q('#nbq')){const s=document.createElement('style');s.id='nbq';s.textContent='.nbq .queue{height:1380px!important;max-height:none!important}.nbq .queue__scrollable{height:1300px!important;max-height:none!important}';document.head.append(s)}
 if(!R.classList.contains('nbq')){R.classList.add('nbq');k?.click();window.dispatchEvent(new Event('resize'));return{loading:true,items:[]}}
 return{path:'queue',top:null,items:[...p.querySelectorAll('.queueItemView')].map(e=>({y:+(/, *(-?[\\d.]+)px/.exec(e.parentElement.style.transform)||[])[1]||0,id:+S.num(e),kind:'track',title:t(q('.queueItemView__title',e)),href:S.href(q('.queueItemView__title a',e)),artist:t(q('.queueItemView__username',e)),by:S.href(q('.queueItemView__username',e)),cover:S.img(e),info:t(q('.queueItemView__duration',e)),group:'',on:S.on(e,'.sc-button-like'),now:e.classList.contains('m-active')})).sort((a,b)=>a.y-b.y)}`);
exports.queueOff = run(
  `${PANEL}if(!R.classList.contains('nbq'))return true;R.classList.remove('nbq');q('.queue__hide')?.click();return true`,
);
const QUEUE = { play: '.queueItemView__playButton .sc-button-play', remove: '.removeFromNextUp' };
exports.queue = (id, what) =>
  what == 'clear'
    ? run(`const b=q('.queue__clear');if(!b)return false;b.click();return true`)
    : Object.hasOwn(QUEUE, what)
      ? run(`const b=q('[data-nbi="${id | 0}"] ${QUEUE[what]}');if(!b)return false;b.click();return true`)
      : null;
exports.login = run(`const b=q('.loginButton');if(!b)return false;b.click();return true`);
