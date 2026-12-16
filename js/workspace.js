(()=>{
 const root=document.documentElement,frame=document.querySelector('iframe'),[eq,rank]=document.querySelectorAll('.switch a'),actions=document.querySelectorAll('header button'),waiting=document.querySelector('#waiting')
 let ready=false,active=false,savedY=0,pending=null
 const shared=/^#(m|ex)=/.test(location.hash)?location.hash:''
 const worksheet=location.hash.startsWith('#w=')?location.hash:''
 function warm(){
  if(!frame.hasAttribute('src'))frame.src='panel.html'+(location.search==='?check'?'?check':'')+shared
 }
 function sync(){
  const next=/^#(rankings$|m=|ex=)/.test(location.hash)
  if(next&&!active)savedY=scrollY
  active=next
  root.classList.toggle('ranking',active)
  if(active)root.classList.add('visited')
  for(const a of [rank,eq])if((a===rank)===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  actions.forEach(b=>b.disabled=active&&!ready)
  document.title='Meridian Studio · '+(active?'Rankings':'Equations')
  if(active){warm();scrollTo(0,0)}else scrollTo(0,savedY)
 }
 function go(next){
  if(next===active)return
  history.pushState(null,'',location.pathname+location.search+(next?'#rankings':M.studio.shared()?worksheet:''))
  sync()
 }
 for(const a of [eq,rank,document.querySelector('.logo')])a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();go(a===rank)}
 rank.addEventListener('pointerenter',warm,{once:true})
 window.addEventListener('popstate',sync)
 document.querySelector('header').addEventListener('click',e=>{
  const button=e.target.closest('[data-do]');if(!button||!active)return
  e.stopPropagation();const api=frame.contentWindow.M
  if(button.dataset.do==='examples')api.app.ACT['open-start']()
  else M.studio.newRanking(()=>{api.app.ACT['load-blank']();frame.contentDocument.querySelector('.title-in').select()})
 })
 document.addEventListener('keydown',e=>{if(active&&ready&&!document.querySelector('dialog').open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.stopImmediatePropagation();frame.contentWindow.M.store[e.shiftKey?'redo':'undo']()}},true)
 function transfer(){
  if(!pending||!ready)return
  const api=frame.contentWindow.M,{model,count}=pending,{axis}=model,lines=model.lines.filter(l=>!l.hidden),engine=M.studio.compile(model)
  const cols=lines.map((l,i)=>({id:'result'+i,label:l.label,type:'number',unit:'',formula:''}))
  const rows=Array.from({length:count},(_,i)=>{
   const x=axis.min+(axis.max-axis.min)*(i/(count-1)),vals=engine.run({[axis.id]:x}).values
   return {id:'r'+i,label:axis.id+' = '+Number(x.toPrecision(7)),v:Object.fromEntries(cols.map((c,j)=>[c.id,vals[lines[j].id]??null]))}
  })
  if(api.state.ui.modal)api.app.ACT['close-modal']()
  api.store.load({name:model.title,question:'Which '+axis.label.toLowerCase()+' value works best?',method:'add',columns:cols,rows,knobs:[],rules:[],criteria:cols.slice(0,8).map(c=>api.model.crit(c.id,c.id,5,{want:'more'}))},{guide:false})
  pending=null;frame.contentWindow.scrollTo(0,0);api.store.toast('Points imported · Adjust weights and directions')
 }
 M.studio.rank=(model,count)=>{pending={model,count};go(true);transfer()}
 window.studioReady=()=>{ready=true;root.classList.add('ready');actions.forEach(b=>b.disabled=false);transfer()}
 frame.onload=()=>{if(frame.hasAttribute('src')&&!ready&&frame.contentWindow.location.href!=='about:blank'){waiting.textContent='Could not open Rankings. Reload to try again.'}}
 sync()
 if(!location.search.includes('check')&&!navigator.connection?.saveData)setTimeout(()=>window.requestIdleCallback?requestIdleCallback(warm,{timeout:2000}):warm(),900)
})()