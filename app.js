// 1) 영상 보기: 화면 전체를 쓰는 재생 창. 뒤로 가기, Esc, 닫기, 영상 끝에서 원래 자리로 돌아온다.
const small=matchMedia('(max-width:900px)').matches,net=navigator.connection;
let slow=!!net&&(net.saveData||/2g|3g/.test(net.effectiveType||'')); // downlink는 처음 접속한 브라우저에서 실제보다 낮게 나와 쓰지 않는다
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
{
  const NAME={bls:'BLOG LAB STUDIO 출시 필름',lasttrain:'THE LAST TRAIN',ondelune:'ONDELUNE'};
  let d,vid,from,at=0;
  const make=()=>{d=document.createElement('dialog');d.className='player';
    d.innerHTML='<video controls playsinline></video><p role="status"></p><button class="x" aria-label="영상 닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1l14 14M15 1L1 15" stroke="currentColor" stroke-width="2"/></svg></button>';
    vid=d.firstChild;document.body.append(d);
    d.querySelector('.x').onclick=leave;d.addEventListener('cancel',e=>{e.preventDefault();leave()});
    vid.addEventListener('ended',leave);
    vid.addEventListener('error',()=>{if(vid.getAttribute('src'))d.querySelector('p').textContent='영상을 불러오지 못했습니다. 연결을 확인한 뒤 다시 열어 주세요.'})};
  const leave=()=>{if(d.open)history.state?.film?history.back():shut()};
  const shut=()=>{if(!d?.open)return;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    vid.pause();vid.removeAttribute('src');vid.replaceChildren();vid.load();d.close();window.__ambient?.();scrollTo({top:at,behavior:'instant'});const f=from;f.focus({preventScroll:true});setTimeout(()=>{scrollTo({top:at,behavior:'instant'});f.focus({preventScroll:true});history.scrollRestoration='auto'},0)};
  const open=(a,push)=>{
    if(!d)make();if(d.open)return;from=a;d.setAttribute('aria-label',NAME[a.dataset.film]);d.querySelector('p').textContent='';
    if(a.dataset.sub){const t=document.createElement('track');Object.assign(t,{kind:'captions',srclang:'ko',label:'한국어',src:a.dataset.sub,default:true});vid.append(t)}
    vid.src=small||slow?a.href.replace(/\.mp4$/,'_m.mp4'):a.href;at=scrollY;history.scrollRestoration='manual';if(push)history.pushState({film:a.dataset.film},'');d.showModal();window.__ambient?.();vid.focus();
    vid.play().catch(()=>{})}; // 재생이 거부되면 기본 재생 버튼이 남는다
  addEventListener('popstate',e=>{const a=e.state?.film&&document.querySelector(`[data-film="${e.state.film}"]`);a&&!document.documentElement.classList.contains('intro')?open(a,false):shut()});
  addEventListener('pageshow',()=>{if(history.state?.film&&!d?.open)history.back()},{once:true}); // 영상 창을 연 채 새로 고친 경우: 영상용 방문 기록에서 원래 화면 기록으로 돌아간다
  addEventListener('pagehide',()=>vid?.pause());
  document.addEventListener('click',e=>{const a=e.target.closest('[data-film]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(!window.__leaving)open(a,true)});
  document.querySelectorAll('.nav details a').forEach(a=>a.addEventListener('click',()=>a.closest('details').open=false));
}

// 2) 페이지 사이 이동: 카드가 눌리고 → 메인이 어두워지고 → 상세가 밝아지며 해당 부분으로 내려간다. 시간은 T에서만 바꾼다(밀리초)
{
  const T={press:150,out:230,outDelay:70,in:260,glide:680,mark:320};
  const BASE=new URL('.',document.currentScript.src),MAIN=!!document.getElementById('stage'),pg=document.getElementById('page'),nav=window.__nav||{},de=document.documentElement;
  const put=(k,x)=>{try{sessionStorage.setItem('mj-'+k,JSON.stringify(x))}catch{}},get=k=>{try{return JSON.parse(sessionStorage.getItem('mj-'+k))}catch{return null}};
  const ease=p=>p<.5?4*p*p*p:1-(-2*p+2)**3/2;
  let busy=false,fx=[],stop=null,back;
  // 부드러운 스크롤. 목표를 매번 다시 재서 그림이나 글꼴이 늦게 와도 어긋나지 않고, 사용자가 움직이면 바로 멈춘다
  function glide(el,ms=T.glide){
    stop?.();const goal=()=>Math.max(0,Math.min(el?el.getBoundingClientRect().top+scrollY:0,de.scrollHeight-innerHeight));
    return new Promise(done=>{
      const from=scrollY,EV=['wheel','touchstart','pointerdown','keydown'];let t0,raf;
      const end=ok=>{cancelAnimationFrame(raf);EV.forEach(e=>removeEventListener(e,off));stop=null;done(ok)},off=()=>end(false);stop=off;
      EV.forEach(e=>addEventListener(e,off,{passive:true}));
      if(reduce.matches){scrollTo(0,goal());return end(true)}
      const step=t=>{t0??=t;const p=Math.min(1,(t-t0)/ms);scrollTo(0,from+(goal()-from)*ease(p));p<1?raf=requestAnimationFrame(step):end(true)};raf=requestAnimationFrame(step)})}
  // 같은 페이지 안의 이동(연락처, 맨 위로). 멀면 살짝 어두워진 사이에 목표 근처로 옮긴 뒤 내려간다
  async function within(el,focus){
    const far=Math.abs(el?el.getBoundingClientRect().top:scrollY)>innerHeight*2.5&&!reduce.matches;
    if(far){await pg.animate([{opacity:1},{opacity:0}],{duration:140}).finished;const y=el?el.getBoundingClientRect().top+scrollY-innerHeight*1.4:innerHeight*.6;scrollTo(0,y);pg.animate([{opacity:0},{opacity:1}],{duration:240})}
    if(await glide(el)&&focus){focus.tabIndex=-1;focus.focus({preventScroll:true})}}
  function reset(){clearTimeout(back);busy=false;window.__leaving=false;window.__ambient?.();fx.forEach(a=>a.cancel());fx=[]}
  const fadeIn=()=>pg.animate([{opacity:0},{opacity:1}],{duration:reduce.matches?120:T.in,easing:'ease-out'});
  function leave(e,a){
    const u=new URL(a.href),toMain=u.pathname===BASE.pathname;
    put('go',{t:Date.now(),key:e.detail===0,how:toMain?(a.hasAttribute('data-back')?'back':'top'):'in'});
    if(MAIN)put('main',{y:scrollY,i:[...pg.querySelectorAll('a')].indexOf(a)});
    if(reduce.matches)return; // 움직임 줄이기: 바로 이동하고 도착 화면만 짧게 밝아진다
    e.preventDefault();busy=true;window.__leaving=true;window.__ambient?.();const card=a.closest('.card');
    if(card)fx.push(card.animate([{transform:'none'},{transform:'scale(.975)'}],{duration:T.press,easing:'ease-out',fill:'forwards'}));
    fx.push(pg.animate([{opacity:1},{opacity:0}],{duration:T.out,delay:card?T.outDelay:0,easing:'ease-in',fill:'forwards'}));
    setTimeout(()=>location.href=a.href,T.out+(card?T.outDelay:0));back=setTimeout(reset,8000)} // 이동이 막히면 화면을 되돌린다
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target||a.dataset.film)return;
    const u=new URL(a.href);if(u.origin!==location.origin||!u.pathname.startsWith(BASE.pathname))return;
    if(busy)return e.preventDefault();
    if(u.pathname===location.pathname){e.preventDefault();if(u.hash==='#contact')within(document.getElementById('contact'),document.getElementById('contact'));else within(null,a.hasAttribute('data-quiet')?null:document.querySelector('h1'));return}
    leave(e,a)});
  // 미리 받아 두면 카드를 누른 뒤 기다림이 짧다
  const seen=new Set([location.pathname]);const pre=e=>{const a=e.target.closest?.('a[href]');if(!a||a.dataset.film||a.target||net?.saveData)return;const u=new URL(a.href);if(u.origin!==location.origin||seen.has(u.pathname)||!u.pathname.startsWith(BASE.pathname))return;seen.add(u.pathname);const l=document.createElement('link');l.rel='prefetch';l.href=u.pathname;document.head.append(l)};
  for(const n of ['pointerover','focusin','touchstart'])document.addEventListener(n,pre,{passive:true});
  // 뒤로 가기로 보관된 화면이 그대로 돌아온 경우
  addEventListener('pageshow',e=>{if(!e.persisted)return;const was=get('at');put('at',MAIN?'main':'detail');if(MAIN&&was==='main'&&!reduce.matches)return location.reload(); // 다른 사이트에 나갔다 온 것은 재접속이다
    reset();if(!de.classList.contains('intro'))fadeIn();const m=MAIN&&was==='detail'&&get('main'),el=m&&pg.querySelectorAll('a')[m.i];if(el)quiet(el)});
  // 도착
  pg.addEventListener('animationend',e=>{if(e.target===pg)de.classList.remove('arrive')});
  const quiet=el=>{if(!nav.key){el.classList.add('quiet');addEventListener('keydown',()=>el.classList.remove('quiet'),{once:true})}el.focus({preventScroll:true})};
  if(MAIN&&nav.home){const m=get('main');
    if(nav.how==='back'&&m){scrollTo(0,m.y);const el=pg.querySelectorAll('a')[m.i];if(el)quiet(el)}
    else if(nav.how==='pop'&&m){const el=pg.querySelectorAll('a')[m.i];if(el)quiet(el)}
    else if(nav.how==='top')document.getElementById('h').focus({preventScroll:true})}
  if(nav.to){(async()=>{
    const el=document.querySelector(nav.to),hash=()=>{if(location.hash!==nav.to)history.replaceState(history.state,'',nav.to)};if(!el)return hash();
    const y=()=>el.getBoundingClientRect().top+scrollY;scrollTo(0,Math.max(0,y()-innerHeight*.55));
    const o={delay:T.glide-170,duration:T.mark,easing:'ease-out',fill:'backwards'};
    const hl=[...el.children].map(c=>c.animate([{opacity:.45},{opacity:1}],o)),h2=el.querySelector('h2');if(h2)hl.push(h2.animate([{color:'#8DB39B'},{color:'#F2EBDD'}],{...o,duration:T.mark*2}));
    let moved=false;const EV=['wheel','touchstart','pointerdown','keydown'],mv=()=>moved=true;EV.forEach(n=>addEventListener(n,mv,{passive:true,once:true}));
    const ok=await glide(el);if(ok)hash();else hl.forEach(a=>a.cancel()); // 사용자가 멈추면 주소와 강조도 적용하지 않는다
    window.__arrived=Math.round(performance.now());
    if(ok&&!moved){el.tabIndex=-1;el.focus({preventScroll:true})}
    const fix=()=>{if(ok&&!moved&&Math.abs(y()-scrollY)>1&&scrollY+innerHeight<de.scrollHeight-1)scrollTo(0,y())}; // 늦게 온 글꼴이나 그림 때문에 밀린 만큼만 바로잡는다
    document.fonts.ready.then(fix);if(document.readyState!=='complete')addEventListener('load',()=>requestAnimationFrame(fix),{once:true});
  })()}
}

// 3) 배경 움직임: 보이지 않을 때(다른 탭, 화면 밖, 영상 창, 페이지 이동 중)와 데이터 절약 모드에서는 멈춘다
{
  const amb=document.querySelector('.amb');
  if(amb){let seen=true;const f=()=>document.documentElement.classList.toggle('still',document.hidden||!seen||!!net?.saveData||!!document.querySelector('.player[open]')||!!window.__leaving);
    new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;f()}).observe(amb);
    document.addEventListener('visibilitychange',f);window.__ambient=f;f()}
}

// 4) 첫 화면: poster → intro → choice → body → transition → main
const root=document.documentElement;
if(root.classList.contains('intro')){
  const $=i=>document.getElementById(i),stage=$('stage'),frame=$('frame'),main=$('page'),go=$('go'),V={intro:$('vi'),body:$('vb')};
  const src=n=>`video/${n}${slow?'_s':small?'_m':''}.mp4`;
  const log=window.__log=[];let state='poster',cur='intro',active=false,leaving=false,seq=0,pos=0,stamp=0,held=false,keys=false;
  const set=(s,why='')=>{state=s;stage.dataset.state=s;log.push({s,why,t:Math.round(performance.now())})};
  const v=()=>V[cur],mark=()=>{pos=v().currentTime;stamp=performance.now()};
  const ask=(label,msg,focus=true)=>{go.lastChild.textContent=label;$('msg').textContent=msg;if(focus){const a=document.activeElement;if(!a||a===document.body||!a.checkVisibility?.()){go.classList.toggle('quiet',!keys);go.focus({preventScroll:true})}}};
  const pauseIcon=()=>{const p=v().paused;$('pause').setAttribute('aria-label',p?'계속 재생':'일시 정지');$('pause').classList.toggle('on',p)};
  // 소리는 켜진 상태가 기본이다. 브라우저가 소리 있는 자동 재생을 막으면 소리 없이 시작하고, 화면을 처음 누르거나 Enter·스페이스를 누르는 순간 켠다
  let blocked=false;const sound=on=>{V.intro.muted=V.body.muted=!on;$('sound').lastChild.textContent=on?'소리 끄기':'소리 켜기';$('ui').classList.toggle('mute',!on);if(on)$('say').textContent=''};
  // 소리를 켜는 순간 기기가 영상을 멈추면(iOS) 바로 이어서 재생한다. 사용자가 누른 일시 정지는 그대로 둔다
  let grace=0;const loud=()=>{const on=active&&!held&&!v().paused;sound(true);if(on){grace=performance.now()+600;play(v()).catch(denied)}};
  // 소리가 막혔을 때만: 가운데 반투명 아이콘으로 2.6초 알리고, 소리 버튼 자리로 옮겨 가 조절하는 곳을 알려 준다. 먼저 누르면 소리가 켜지며 바로 옮겨 간다
  let fly=null,hush;const cue=()=>{const c=$('cue');if(fly||state==='choice'||leaving)return;c.hidden=false;$('say').textContent=c.lastChild.textContent;let gone=false,t;
    const arm=()=>{clearTimeout(t);if(!document.hidden&&!gone)t=setTimeout(()=>fly?.(),2600)}; // 다른 탭에 있는 동안은 시간을 세지 않는다
    const end=()=>{clearTimeout(t);document.removeEventListener('visibilitychange',arm)};document.addEventListener('visibilitychange',arm);arm();
    hush=()=>{gone=true;end();$('say').after(c);c.getAnimations({subtree:true}).forEach(a=>a.cancel());c.hidden=true;$('say').textContent='';fly=null}; // 영상 오류로 끊긴 경우. 안내가 이미 끝났어도 되돌려 놓아, 다시 시도한 뒤 소리가 또 막히면 다시 알린다
    const me=fly=async()=>{if(gone)return;gone=true;end();if(leaving)return c.remove(); // 안내 중에 건너뛴 경우
      const i=c.firstChild,a=i.getBoundingClientRect(),b=$('sound').firstChild.getBoundingClientRect();
      if(b.width)try{c.lastChild.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});
        await i.animate([{transform:'none',opacity:1},{opacity:1,offset:.75},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height/2-a.top-a.height/2}px) scale(${b.width/i.firstChild.getBoundingClientRect().width})`,opacity:.2}],{duration:750,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'}).finished;
        $('sound').animate([{boxShadow:'inset 0 0 0 1.5px #F2EBDD,0 0 0 0 #F2EBDD66'},{boxShadow:'inset 0 0 0 1.5px #F2EBDD99,0 0 0 12px #F2EBDD00'}],{duration:700,easing:'ease-out'})}catch{}
      if(fly===me)c.remove()}};
  const play=x=>x.play().catch(e=>{if(e.name!=='NotAllowedError'||x.muted)throw e;blocked=true;sound(false);return x.play().then(cue)});
  // 재생 중에 누른 일시 정지는 소리를 켜지 않는다. 다시 재생할 때 켠다
  const wake=e=>{if(!blocked||leaving||(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')||e.target.closest?.(v().paused?'#sound,#skip,#main':'#sound,#pause,#skip,#main')||navigator.userActivation?.hasBeenActive===false)return;blocked=false;loud();fly?.()};
  for(const n of ['click','keydown'])addEventListener(n,wake,true);
  // 재생 위치가 8초 동안 그대로면 오류로 처리한다
  setInterval(()=>{if(leaving)return;if(!active||held||document.hidden||v().currentTime!==pos)mark();else if(performance.now()-stamp>8000){slow=true;fail('timeout')}},500);
  function fail(why){if(leaving||(state==='error'&&!active))return;active=false;hush?.();seq++;v().pause();set('error',why);ask('다시 시도','영상을 불러오지 못했습니다')}
  function denied(e){if(leaving||e.name==='AbortError')return;if(e.name==='NotAllowedError'){active=false;set('denied');ask('영상 재생','')}else fail(e.name)}
  async function start(n,force,tap){
    if(leaving||(state===n&&!v().paused))return;
    const id=++seq;cur=n;active=true;held=false;const x=v();
    if(force||!x.getAttribute('src')||x.error){x.preload='auto';x.src=src(n);x.load()}
    mark();
    if(!tap&&n==='intro'&&x.readyState<4)await new Promise(r=>{x.addEventListener('canplaythrough',r,{once:true});x.addEventListener('error',r,{once:true});setTimeout(r,4000)});
    if(leaving||id!==seq||document.hidden)return; // 숨겨진 탭에서는 돌아왔을 때 시작한다
    try{await play(x)}catch(e){if(id===seq)denied(e)}
  }
  for(const [n,x] of Object.entries(V)){
    x.addEventListener('playing',()=>{if(leaving){x.pause();return}if(!active||n!==cur)return;held=false;if(state!==n)set(n);pauseIcon()});
    x.addEventListener('pause',()=>{if(active&&n===cur&&state===n&&x.paused&&!x.ended&&!document.hidden){if(!held&&performance.now()<grace){grace=0;play(x).catch(denied)}else held=true}pauseIcon()}); // 기기가 멈춘 경우도 일시 정지로 본다
    x.addEventListener('error',()=>{if(x.getAttribute('src')&&n===cur&&active)fail('media-error')});
    x.addEventListener('ended',()=>{if(leaving||n!==cur)return;active=false;
      if(n==='intro'){set('choice');ask('영상 이어서 보기','');V.body.preload=net?.saveData?'metadata':'auto';V.body.src=src('body');V.body.load()}else toMain('ended')});
  }
  // 건너뛰기, 메인으로 이동, 영상 종료가 모두 이 함수 하나로 끝난다
  async function toMain(why){
    if(leaving)return;leaving=true;active=false;seq++;const atLogo=state==='choice'||why==='ended';
    v().pause();$('ui').inert=true;if(state==='choice')frame.classList.add('zoom');if(cur==='body')V.body.classList.add('on');root.classList.add('opening');scrollTo(0,0);set('transition',why);
    const all=[...document.querySelectorAll('.bento .card')],tiles=[];
    if(!reduce.matches)try{
      const b=frame.getBoundingClientRect(),k=b.width/1920,U=4.6;
      // 로고 조각의 위치와 모서리(영상 제작 파일과 같은 값)
      const P=[[14,8,24,47,4,4],[44,8,32.5,31,4,15.5],[44,45,41.5,43,4,21.5],[14,61,24,27,4,4]].map(([x,y,w,h,l,r])=>({left:b.left+(731.15+x*U)*k,top:b.top+(179.2+y*U)*k,width:w*U*k,height:h*U*k,r:`${l*U*k}px ${r*U*k}px ${r*U*k}px ${l*U*k}px`}));
      const px=o=>({left:o.left+'px',top:o.top+'px',width:o.width+'px',height:o.height+'px'});
      const wait=ms=>new Promise(r=>setTimeout(r,ms)),pair=[0,1,2,4];
      P.forEach((p,i)=>{const t=document.createElement('i');t.className='tile';Object.assign(t.style,px(p),{borderRadius:p.r});tiles.push(t);stage.append(t);
        if(!atLogo)t.animate([{opacity:0},{opacity:1}],{duration:280})});
      frame.animate([{opacity:1},{opacity:0}],{duration:280,fill:'forwards'});
      const run=async()=>{
        await wait(atLogo?160:420);stage.classList.add('clear');
        const jobs=tiles.map((t,i)=>{const c=all[pair[i]],r=c.getBoundingClientRect(),s=getComputedStyle(c);
          const a=t.animate([{...px(P[i]),borderRadius:P[i].r,backgroundColor:'#F0EADC'},{...px(r),borderRadius:`${s.borderTopLeftRadius} ${s.borderTopRightRadius} ${s.borderBottomRightRadius} ${s.borderBottomLeftRadius}`,backgroundColor:s.backgroundColor}],{duration:950,delay:i*45,easing:'cubic-bezier(.7,0,.2,1)',fill:'both'});
          return a.finished.then(()=>{c.classList.add('in');return t.animate([{opacity:1},{opacity:0}],{duration:320,fill:'both'}).finished})});
        // 나머지 세 장은 옆 카드 뒤에서 갈라져 나온다
        const rest=[[3,2],[5,4],[6,4]].map(async([i,n],q)=>{await wait(820+q*70);const c=all[i],r=c.getBoundingClientRect(),m=all[n].getBoundingClientRect(),row=Math.abs(r.top-m.top)<4;
          c.classList.add('in');return c.animate([{transform:row?`translateX(${m.right-r.right}px)`:`translateY(${m.bottom-r.bottom}px)`,opacity:0},{opacity:1,offset:.4},{transform:'none',opacity:1}],{duration:620,easing:'cubic-bezier(.2,.8,.2,1)'}).finished});
        await Promise.all([...jobs,...rest])};
      await Promise.race([run(),wait(4000)]);
    }catch(e){log.push({s:'recovered',why:String(e)})} // 움직임이 실패해도 메인은 열린다
    for(const x of Object.values(V)){x.removeAttribute('src');x.load()}
    root.classList.remove('intro','opening');stage.remove();main.inert=false;log.push({s:'main',why,t:Math.round(performance.now())});stage.dataset.state='main';$('h').focus({preventScroll:true});
    if(location.hash.length>1)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:reduce.matches?'auto':'smooth'}); // 메인의 특정 위치 주소로 들어온 경우
  }
  addEventListener('keydown',()=>{keys=true;go.classList.remove('quiet')});addEventListener('pointerdown',()=>keys=false);
  go.onclick=()=>{if(state==='choice')return start('body',false,true);if(state==='error'){if(active)return;$('msg').textContent='다시 불러오는 중입니다'}start(cur,state==='error',true)}; // 다시 불러오는 동안 또 눌러도 겹치지 않는다
  $('main').onclick=()=>toMain('main');$('skip').onclick=()=>toMain('skip');
  $('sound').onclick=()=>{blocked=false;V.intro.muted?loud():sound(false);fly?.()};
  $('pause').onclick=()=>{if(state!=='intro'&&state!=='body')return;if(v().paused){held=false;play(v()).catch(denied)}else{held=true;v().pause()}};
  let bg=false;
  document.addEventListener('visibilitychange',()=>{if(leaving)return;if(document.hidden){if(!v().paused){v().pause();bg=true}return}
    mark();if(bg||(active&&!held&&v().paused)){bg=false;if(active)play(v()).catch(denied)}});
  main.inert=true;set('poster');sound(true);start('intro');
  // 이 파일이 도착하기 전에 누른 건너뛰기와 소리 버튼을 이어서 처리한다(느린 연결)
  removeEventListener('click',window.__tap,true);if(window.__early)$(window.__early).click();
}
