/* Shared by /archivio and /vr: encryption (PBKDF2-SHA256 + AES-GCM) and the true-scale line. */
const PC={
  b64e(u){const a=u instanceof Uint8Array?u:new Uint8Array(u);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s);},
  b64d(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));},
  async key(pw,salt,it){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:it,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);},
  async enc(obj,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),it=250000;
    const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await PC.key(pw,salt,it),new TextEncoder().encode(JSON.stringify(obj)));
    return JSON.stringify({v:1,it,salt:PC.b64e(salt),iv:PC.b64e(iv),ct:PC.b64e(ct)});},
  async dec(txt,pw){const o=JSON.parse(txt);
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:PC.b64d(o.iv)},await PC.key(pw,PC.b64d(o.salt),o.it),PC.b64d(o.ct));
    return JSON.parse(new TextDecoder().decode(pt));},
  esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));},
  dim(o){return o.h+' × '+o.w+' cm';},
  eur(n,sep){return n?'€ '+String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,sep||'.'):'—';},
  // suggested price: coefficient by size (base + height), rounded to 100
  price(h,w){const s=(+h)+(+w);const k=s<=80?2:s<=120?1.7:s<=200?1.5:1.3;return Math.round(s*10*k/100)*100;},
  // printable catalogue: cover + one work per page (large image), then print/save as PDF
  async catalog(L,o){
    const it=o.lang==='it',cap=s=>{s=String(s||'');return s.charAt(0).toUpperCase()+s.slice(1);};
    const d=new Date().toLocaleDateString(it?'it-IT':'en-GB',{month:'long',year:'numeric'});
    let el=document.getElementById('cat');if(!el){el=document.createElement('div');el.id='cat';document.body.appendChild(el);}
    const F='"Helvetica Neue",Helvetica,Arial,sans-serif',cx=document.createElement('canvas').getContext('2d'),TW=110*96/25.4;
    const fit=(s,wt)=>{cx.font=`${wt} 100px ${F}`;return (100*TW/cx.measureText(s).width).toFixed(2)+'px';};
    const lines=[['Pietro Catarinella','n',500],['The Aftergaze','s',200]];
    const foot='<p class="ft">www.pietrocatarinella.com</p>';
    el.innerHTML=`<section class="cv"><div class="ttl">${lines.map(([s,c,wt])=>`<p class="${c}" style="font-size:${fit(s,wt)};font-weight:${wt}">${PC.esc(s)}</p>`).join('')}${(s=>`<p class="s2" style="font-size:${fit(s,300)};font-weight:300">${PC.esc(s)}</p>`)(o.sub+' · '+cap(d))}</div></section>`+
      L.map(w=>`<section class="pg"><img src="${o.img}f/${PC.esc(w.img)}" alt=""><div class="cp"><p><b>${PC.esc(w.t)}</b>, ${PC.esc(w.y)}</p><p>${PC.esc(cap(it?w.tec:w.tecEn))}, ${PC.dim(w)}</p>${o.prices?`<p>${PC.eur(w.prezzo,it?'.':',')}</p>`:''}</div>${foot}</section>`).join('');
    await Promise.all([...el.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
    document.body.classList.add('pcat');let ps=document.getElementById('catpg');if(!ps){ps=document.createElement('style');ps.id='catpg';document.head.appendChild(ps);}ps.textContent='@page{size:A4;margin:0}';
    const off=()=>{document.body.classList.remove('pcat');ps.textContent='';removeEventListener('afterprint',off);};addEventListener('afterprint',off);
    print();
  },
  printList(){document.body.classList.remove('pcat');const ps=document.getElementById('catpg');if(ps)ps.textContent='';print();},
  // works in a row, each at true scale relative to the others
  line(el,L,img,showPrice,sep){
    const max=Math.max(1,...L.map(o=>+o.h));const H=Math.max(240,Math.min(innerHeight*0.58,620));const k=H/max;
    el.style.setProperty('--H',H+'px');
    el.innerHTML=L.map(o=>`<figure><div class="fr"><a href="#o-${PC.esc(o.id)}"><img src="${img}t/${PC.esc(o.img)}" alt="${PC.esc(o.t)}" style="height:${Math.round(o.h*k)}px;width:auto" loading="lazy"></a></div><figcaption><b>${PC.esc(o.t)}</b>, ${PC.esc(o.y)}<span>${PC.esc(o.tecEn)}, ${PC.dim(o)}</span>${showPrice?`<span>${PC.eur(o.prezzo,sep)}</span>`:''}</figcaption></figure>`).join('');
  },
  step(el,d){const f=[...el.children],c=el.scrollLeft+el.clientWidth/2;let i=f.findIndex(x=>x.offsetLeft+x.offsetWidth/2>=c-2);if(i<0)i=f.length-1;
    const t=f[Math.max(0,Math.min(f.length-1,i+d))];t&&el.scrollTo({left:t.offsetLeft+t.offsetWidth/2-el.clientWidth/2,behavior:'smooth'});}
};
