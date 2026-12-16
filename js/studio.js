(()=>{
const $=s=>document.querySelector(s),esc=M.util.esc,{compile,examples}=M.studio,clone=structuredClone.bind(window),key='meridian.equations.v1',dialog=$('dialog'),chart=$('#chart'),past=[],future=[]
const paths={wave:'M2 13Q7 -4 12 12T22 11',rank:'M4 20V11H8V20ZM10 20V4H14V20ZM16 20V8H20V20Z',book:'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',plus:'M5 12H19M12 5V19',undo:'M8 5L3 10L8 15M3 10H15A5 5 0 0 1 15 20H10',redo:'M16 5L21 10L16 15M21 10H9A5 5 0 0 0 9 20H14',share:'M12 15V2M7 7L12 2L17 7M4 12V20Q4 21 6 21H18Q20 21 20 20V12',sliders:'M3 7H7M11 7H21M3 17H13M17 17H21M7 7A2 2 0 1 0 11 7A2 2 0 1 0 7 7M13 17A2 2 0 1 0 17 17A2 2 0 1 0 13 17',plot:'M3 3V21H22M6 15Q10 3 14 11T22 6',settings:'M4 6H20M4 12H20M4 18H20M9 4V8M15 10V14M7 16V20',expand:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',target:'M21 12A9 9 0 1 1 12 3A9 9 0 0 1 21 12M17 12A5 5 0 1 1 12 7A5 5 0 0 1 17 12M12 12h.01',info:'M21 12A9 9 0 1 1 12 3A9 9 0 0 1 21 12M12 11V16M12 8h.01',edit:'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',close:'M6 6L18 18M18 6L6 18',arrow:'M4 12H20M14 6L20 12L14 18',dots:'M5 12h.2M12 12h.2M19 12h.2'}
const icon=k=>k==='fx'?'<em>ƒx</em>':`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
const colors=['#309e91','#e8885e','#8057d4','#5284d0','#c55187','#919936'],tone=i=>colors[i%6],num=v=>!Number.isFinite(v)?'—':Math.abs(v)>99999||v&&Math.abs(v)<.001?v.toExponential(2):String(+v.toFixed(3)),fmt=v=>Number.isFinite(v)?v.toFixed(2):'—'
let m=clone(examples[0]),engine,drag,answer,notice,shared=false,drawn=[0,0]
function toast(text){clearTimeout(notice);$('#status').textContent=text;notice=setTimeout(()=>$('#status').textContent='',2600)}
const testMode=location.search==='?check'&&window.parent!==window
try{const link=location.hash.startsWith('#w=');const data=link?M.util.b64d(location.hash.slice(3)):!testMode&&localStorage.getItem(key);if(data){const model=JSON.parse(data);compile(model);m=model;shared=link}}catch{toast('Could not load worksheet')}
function save(){if(testMode)return;try{localStorage.setItem(key,JSON.stringify(m));if(shared){history.replaceState(null,'',location.pathname);shared=false}}catch{toast('Changes not saved')}}
function commit(next,prior=m){const prepared=compile(next);past.push(clone(prior));if(past.length>80)past.shift();future.length=0;m=next;save();render(prepared)}
function historyStep(from,to){if(from.length){to.push(m);m=from.pop();save();render()}}
const opt=(v,t,s)=>`<option value="${esc(v)}" ${v===s?'selected':''}>${esc(t)}</option>`
let redraw=0,hover=0,cache,worker,revision=0
function invalidate(){revision++;worker?.terminate();worker=null;$('#answer').replaceChildren()}
function render(prepared){
 cancelAnimationFrame(redraw);redraw=0
 engine=prepared||compile(m);$('#title').innerHTML=esc(m.title)+icon('edit');$('#undo').disabled=!past.length;$('#redo').disabled=!future.length
 $('#parameters').innerHTML=m.inputs.map(({id,label,min,max,value},i)=>`<div class="row" style="--tone:${['#8563d5','#32a99b','#ef9368'][i%3]}"><button data-do="input" data-i="${i}" title="Edit ${esc(label)}"><b>${id}</b>${esc(label)}</button><input type="range" aria-label="${esc(label)}" min="${min}" max="${max}" value="${value}" data-slider="${i}" step="any"><input aria-label="${id} value" type="number" step="any" data-value="${i}" value="${num(value)}"></div>`).join('')||'<button data-do="input">+ Add a variable</button>'
 $('#expressions').innerHTML=m.lines.map((l,i)=>`<button class="expression" data-i="${i}" data-do="line" style="--tone:${tone(i)}"><b>${l.id}</b><span>${esc(l.label)}<small>${l.id} = ${esc(l.expr).replace(/\s*\*\s*/g,' · ').replace(/\bpi\b/g,'π').replace(/\^2\b/g,'²')}</small></span><output></output>${icon('dots')}</button>`).join('')||'<button data-do="line">+ Write an equation</button>'
 $('#legend').innerHTML=m.lines.map((l,i)=>`<button data-do="toggle" data-i="${i}" aria-pressed="${!l.hidden}" style="--tone:${tone(i)}"><s></s>${esc(l.label)}</button>`).join('')
 const form=$('#solve'),prev=Object.fromEntries(new FormData(form)),vars=[m.axis,...m.inputs]
 form.innerHTML=m.lines.length?`<label>Equation<select name="out">${m.lines.map(l=>opt(l.id,l.label,prev.out||m.lines.at(-1).id)).join('')}</select></label><label>Goal<select name="mode">${[['target','Equals'],['min','Minimum'],['max','Maximum']].map(([id,t])=>opt(id,t,prev.mode)).join('')}</select></label><label>Value<input name="target" type="number" step="any" required value="${esc(prev.target??0)}"></label><label>Find<select name="key">${vars.map(v=>opt(v.id,v.id,prev.key)).join('')}</select></label><button class="primary">Solve ${icon('arrow')}</button>`:'Add an equation to solve.'
 form.oninput=()=>{if(form.elements.target)form.elements.target.disabled=form.elements.mode.value!=='target';invalidate()};form.oninput();update()
}
function update(){
 document.querySelectorAll('[data-slider]').forEach((el,i)=>{const {min,max,value}=m.inputs[i];el.style.setProperty('--pct',100*(value-min)/(max-min)+'%')})
 const {values,errors}=engine.run();document.querySelectorAll('.expression output').forEach((o,i)=>{const id=m.lines[i].id;o.textContent=fmt(values[id]);o.title=errors[id]||String(values[id])});invalidate();draw()
}
function draw(){
 const {axis:a}=m,lines=m.lines.map((l,i)=>({...l,i})).filter(l=>!l.hidden),w=chart.clientWidth,h=chart.clientHeight,L=43,R=w-20,T=22,B=h-35
 cancelAnimationFrame(hover);drawn=[w,h];chart.onpointermove=chart.onpointerleave=chart.onclick=null
 if(!w)return
 if(!lines.length){chart.textContent=m.lines.length?'Select a curve below':'Add an equation to plot';return}
 const N=400,at=i=>a.min+(a.max-a.min)*(i/N),signature=JSON.stringify([a.id,a.min,a.max,m.inputs.map(p=>[p.id,p.value]),m.lines.map(l=>[l.id,l.expr])])
 if(cache?.signature!==signature)cache={signature,data:Array.from({length:N+1},(_,i)=>engine.run({[a.id]:at(i)}).values)}
 const data=cache.data,ys=[]
 for(const v of data)for(const l of lines)if(Number.isFinite(v[l.id]))ys.push(v[l.id])
 if(!ys.length){chart.textContent='No finite values in this range';return}
 let low=Math.min(0,...ys),high=Math.max(0,...ys),span=high-low||2,pow=10**Math.floor(Math.log10(span/5)),step=([1,2,2.5,5,10].find(n=>n*pow>=span/5)||10)*pow
 low=Math.floor(low/step)*step;high=Math.ceil(high/step)*step;if(low===high){low=-1;high=1}
 const X=x=>L+(x-a.min)/(a.max-a.min)*(R-L),Y=y=>B-(y-low)/(high-low)*(B-T), ticks=w<450?5:10
 let svg=''
 for(let j=0;j<=ticks;j++){const x=at(N*j/ticks),px=X(x);svg+=`<path d="M${px} ${T}V${B}"/><text x="${px}" y="${B+23}" text-anchor="middle">${num(x)}</text>`}
 for(let j=0;j<12&&low+j*step<=high+step*.001;j++){const y=low+j*step,py=Y(y);svg+=`<path d="M${L} ${py}H${R}" ${Math.abs(y)<step*.01?'style="stroke:#c9c3d9;stroke-dasharray:none"':''}/><text x="${L-12}" y="${py+4}" text-anchor="end">${num(+y.toPrecision(9))}</text>`}
 let curves='';for(const {id,i} of lines){let d='',open=false;data.forEach((v,j)=>{const y=Y(v[id]);if(!Number.isFinite(y)){open=false;return}d+=(open?'L':'M')+X(at(j)).toFixed(2)+' '+y.toFixed(2);open=true});const main=id===lines.at(-1).id;curves+=`<path d="${d}" stroke="${tone(i)}" fill="none" stroke-width="${main?3:2.2}" ${main?'':'stroke-dasharray="6 5"'} stroke-linecap="round"/>`}
 chart.innerHTML=`<svg width="100%" height="100%"><g class="grid">${svg}</g>${curves}<g id="marker"></g></svg>`
 function mark(x){const px=X(x),vals=engine.run({[a.id]:x}).values;$('#marker').innerHTML=`<path stroke="#9186a6" stroke-dasharray="3 4" d="M${px} ${T}V${B}"/>`+lines.filter(l=>Number.isFinite(vals[l.id])).map(l=>`<circle cx="${px}" cy="${Y(vals[l.id])}" r="5" fill="${tone(l.i)}" stroke="white" stroke-width="2"/>`).join('')+`<g transform="translate(${Math.min(R-38,Math.max(L+30,px))},${B+18})"><rect x="-40" y="-12" width="80" height="24" rx="8" fill="#f1ebff"/><text fill="#6947b3" text-anchor="middle" y="4">${a.id} = ${num(x)}</text></g>`;document.querySelectorAll('.expression output').forEach((o,i)=>o.textContent=fmt(vals[m.lines[i].id]))}
 const coord=e=>a.min+(a.max-a.min)*Math.min(1,Math.max(0,(e.clientX-chart.getBoundingClientRect().left-L)/(R-L)))
 mark(a.value);chart.onpointermove=e=>{cancelAnimationFrame(hover);hover=requestAnimationFrame(()=>mark(coord(e)))};chart.onpointerleave=()=>{cancelAnimationFrame(hover);mark(a.value)};chart.onclick=e=>{const n=clone(m);n.axis.value=coord(e);commit(n)}
}
new ResizeObserver(()=>{if(chart.clientWidth!==drawn[0]||chart.clientHeight!==drawn[1])draw()}).observe(chart)
$('#parameters').oninput=e=>{const el=e.target,i=el.dataset.slider;if(i==null)return;drag??=clone(m);const p=m.inputs[i];p.value=Math.max(p.min,Math.min(p.max,+Number(el.value).toPrecision(4)));$(`[data-value="${i}"]`).value=num(m.inputs[i].value);if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;update()})}
$('#parameters').onchange=e=>{const el=e.target;if(drag){const old=drag;drag=null;commit(m,old);return}const i=el.dataset.value;if(i==null)return;const n=clone(m),p=n.inputs[i];if(el.value===''){render();return}p.value=+el.value;p.min=Math.min(p.min,p.value);p.max=Math.max(p.max,p.value);commit(n)}
$('#solve').onsubmit=e=>{
 e.preventDefault();invalidate()
 const {out,mode,target,key}=Object.fromEntries(new FormData(e.target)),eng=engine,ticket=revision,args=[out,key,+(target||0),mode]
 const finish=({result,error})=>{
  if(ticket!==revision)return
  worker?.terminate();worker=null
  if(error){$('#answer').textContent=error;return}
  answer={...result,key};$('#answer').innerHTML=`${key} ≈ ${+answer.x.toPrecision(8)} · ${out} ≈ ${num(answer.y)} <button data-do="apply">Apply</button>`
 }
 const fallback=()=>setTimeout(()=>{if(ticket!==revision)return;try{finish({result:eng.solve(...args)})}catch(e){finish({error:e.message})}},20)
 $('#answer').textContent='Solving…'
 try{worker=new Worker('js/core/solve-worker.js');worker.onmessage=e=>finish(e.data);worker.onerror=e=>{e.preventDefault();fallback()};worker.postMessage({model:m,args})}catch{fallback()}
}
function open(title,body,submit,remove){
 $('#modal').innerHTML=`<h2>${title}<button data-do="close" aria-label="Close">${icon('close')}</button></h2><form id="edit">${body}<div id="error" role="alert"></div>${submit?`<footer>${remove?'<button type="button" id="remove">Delete</button>':''}<button class="primary">Save</button></footer>`:''}</form>`
 function act(fn){try{fn(Object.fromEntries(new FormData($('#edit'))));dialog.close()}catch(err){$('#error').textContent=err.message}}
 $('#edit').onsubmit=e=>{e.preventDefault();if(submit)act(submit)};if(remove)$('#remove').onclick=()=>act(remove);dialog.showModal()
}
const field=(name,label,value='',type='text')=>`<label>${label}<input required name="${name}" type="${type}" step="any" maxlength="60" value="${esc(value)}"></label>`
function edit(kind,i){
 const line=kind==='line',axis=kind==='axis',group=line?'lines':'inputs',old=axis?m.axis:m[group][i],v=old||{label:'',id:'',min:0,max:10,value:1,expr:''}
 function draft(data){const n=clone(m),item={id:data.id.trim(),label:data.label.trim()};if(line)item.expr=data.expr;else Object.assign(item,{min:+data.min,max:+data.max,value:+data.value});if(axis)n.axis=item;else if(old)n[group][i]=item;else n[group].push(item)
 if(old&&old.id!==item.id)n.lines.forEach(l=>{const node=engine.nodes.get(l.id);if(node?.refs.includes(old.id))l.expr=M.formula.print(node.ast,s=>s===old.id?item.id:s)})
 return n}
 const symbols=[m.axis,...m.inputs,...m.lines].map(t=>t.id.toLowerCase())
 if(!old)v.id=[...(line?'yzuvw':'abcde'),...Array.from({length:50},(_,k)=>(line?'y':'a')+(k+1))].find(id=>!symbols.includes(id))
 const tokens=[m.axis,...m.inputs,...m.lines].filter(l=>l!==old).map(l=>l.id).concat(['+','−','×','÷','^','(',')','π'])
 open(axis?'Plot range':(old?'Edit ':'Add ')+(line?'equation':'input'),`<div class="fields">${field('label','Name',v.label)+field('id','Symbol',v.id)}</div>`+(line?`<label>Formula<textarea name="expr" maxlength="512" required placeholder="2x + 1">${esc(v.expr)}</textarea></label><div class="tokens">${tokens.map(t=>`<button type="button" data-token="${t}">${t}</button>`).join('')}</div><select aria-label="Insert function" id="functions"><option value="">Insert function…</option>${Object.entries(M.formula.FN).map(([k,f])=>opt(k,f.line+' · '+f.help)).join('')}</select><div id="preview"></div>`:`<div class="fields">${field('min','Minimum',v.min,'number')+field('value',axis?'Cursor':'Value',v.value,'number')+field('max','Maximum',v.max,'number')}</div>`),d=>commit(draft(d)),old&&!axis?()=>{const n=clone(m);n[group].splice(i,1);commit(n)}:null)
 if(!line)return
 const form=$('#edit'),expr=form.elements.expr
 form.oninput=()=>{const d=Object.fromEntries(new FormData(form));try{const r=compile(draft(d)).run();$('#preview').textContent=r.errors[d.id.trim()]||`At ${m.axis.id} = ${num(m.axis.value)} → ${num(r.values[d.id.trim()])}`}catch(e){$('#preview').textContent=e.message}}
 function insert(t,back=0){expr.setRangeText(t,expr.selectionStart,expr.selectionEnd,'end');expr.focus();expr.setSelectionRange(expr.selectionEnd-back,expr.selectionEnd-back);form.oninput()}
 $('.tokens').onclick=e=>{if(e.target.dataset.token){const t=e.target.dataset.token;insert((/[\w)π]$/.test(expr.value.slice(0,expr.selectionStart))&&/^[a-zπ(]/i.test(t)?' × ':'')+t)}};$('#functions').onchange=e=>{if(e.target.value){const k=e.target.value,tail=', '.repeat(M.formula.FN[k].n[0]-1)+')';insert(k+'('+tail,tail.length)}e.target.value=''};if(old)form.oninput()
}
M.studio.shared=()=>shared
M.studio.newRanking=fn=>{open('New ranking','Start with an empty ranking? You can undo this change.',fn);$('#edit .primary').textContent='Start blank'}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');if(!el)return
 const {do:action,i}=el.dataset,n=clone(m)
 switch(action){
 case 'undo':historyStep(past,future);break
 case 'redo':historyStep(future,past);break
 case 'examples':open('Examples',examples.map((a,j)=>`<button class="example" type="button" data-do="load" data-i="${j}">${a.title}<small>${a.hint}</small></button>`).join(''));break
 case 'load':commit(clone(examples[i]));dialog.close();break
 case 'new':case 'title':open(action==='new'?'New worksheet':'Rename worksheet',field('title','Title',action==='new'?'Untitled':m.title),d=>commit(action==='new'?{title:d.title.trim()||'Untitled',axis:{id:'x',label:'x',min:0,max:10,value:5},inputs:[],lines:[]}:{...n,title:d.title.trim()||m.title}));$('#edit input').select();break
 case 'input':case 'axis':case 'line':edit(action,i);break
 case 'toggle':n.lines[i].hidden=!n.lines[i].hidden;commit(n);break
 case 'rank':{
 const lines=n.lines.filter(l=>!l.hidden);if(!lines.length){toast('Show an equation to rank its values');break}
 open('Rank points',`<div>Compare evenly spaced points from ${n.axis.min} to ${n.axis.max}. Each visible equation becomes a column, with the first eight scored equally. This replaces your current ranking. You can undo it in Rankings.</div><label>Number of points<input type="number" name="count" min="2" max="100" value="11" required></label>`,d=>M.studio.rank(n,+d.count));$('#edit .primary').textContent='Create ranking';break}
 case 'expand':$('#plot').classList.toggle('expanded');break
 case 'apply':[n.axis,...n.inputs].find(p=>p.id===answer.key).value=answer.x;commit(n);break
 case 'share':open('Share worksheet',`<label>Snapshot link<input readonly value="${esc(location.href.split('#')[0]+'#w='+M.util.b64e(JSON.stringify(m)))}"></label><button type="button" class="primary" data-do="copy">Copy link</button>`);break
 case 'copy':$('#edit input').select();navigator.clipboard?.writeText($('#edit input').value).then(()=>el.textContent='Copied',()=>el.textContent='Select and copy');break
 case 'close':dialog.close();break
 case 'help':open('Solver','Choose an equation and a goal. Find varies one input or the horizontal axis within its range. Other values stay fixed. The numerical search returns one match or the best extreme it finds. Narrow the range for finer detail. Apply updates the worksheet.');break
 }
})
document.addEventListener('keydown',e=>{if(document.documentElement.classList.contains('ranking')||dialog.open||e.target.matches('input,textarea'))return;if(e.key==='Escape')$('#plot').classList.remove('expanded');if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?historyStep(future,past):historyStep(past,future)}})
render()
})()