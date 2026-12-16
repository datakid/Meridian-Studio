(function(M){
  const F=M.formula, finite=Number.isFinite
  function check(ok,msg){if(!ok)throw Error(msg)}
  function compile(m){
    const {inputs,lines,axis}=m, ids=new Map(), order=[], visiting=new Set(), done=new Set(), nodes=new Map()
    check(typeof m.title==='string'&&Array.isArray(inputs)&&Array.isArray(lines)&&inputs.length+lines.length<=48,'Use up to 48 inputs and equations')
    for(const item of [axis,...inputs,...lines]){
      const {id,label}=item
      check(typeof label==='string'&&label.trim()&&label.length<=60,'Give each item a name')
      check(typeof id==='string'&&/^[a-zA-Z][a-zA-Z0-9_]{0,20}$/.test(id)&&! /^(pi|and|or|not|true|false|yes|no)$/i.test(id),'Use a symbol like a or rate, starting with a letter')
      check(!ids.has(id.toLowerCase()),`“${id}” is already in use`)
      ids.set(id.toLowerCase(),id)
      if(!lines.includes(item))check([item.min,item.max,item.value,item.max-item.min].every(finite)&&item.min<item.max&&item.min<=item.value&&item.value<=item.max,`${label}: check the value and range`)
    }
    ids.set('pi','pi')
    for(const {id,expr} of lines){
      check(typeof expr==='string'&&expr.length<=512,'Keep each equation under 513 characters')
      const {ast,error}=F.parse(expr.replace(/π/g,'pi').replace(/²/g,'^2').replace(/³/g,'^3'),ids)
      check(!error,error?.msg)
      const bound=F.bind(ast,{resolve:s=>ids.get(s.toLowerCase()),suggest:()=>[...ids.values()]})
      check(!bound.error,bound.error?.msg)
      nodes.set(id,{ast,refs:bound.refs})
    }
    function visit(id){
      if(done.has(id)||!nodes.has(id))return
      check(!visiting.has(id),`Circular reference: ${[...visiting,id].join(' → ')}`)
      visiting.add(id);nodes.get(id).refs.forEach(visit);visiting.delete(id);done.add(id);order.push(id)
    }
    lines.forEach(l=>visit(l.id))
    const params=[axis,...inputs],stepsInOrder=order.map(id=>({id,ast:nodes.get(id).ast}))
    function run(overrides={}){
      const values=Object.assign(Object.create(null),{pi:Math.PI}),errors=Object.create(null)
      for(const p of params)values[p.id]=Object.hasOwn(overrides,p.id)?overrides[p.id]:p.value
      for(const {id,ast} of stepsInOrder){
        try{
          const v=F.evaluate(ast,values)
          check(finite(v),'Expected a finite number');values[id]=v
        }catch(e){errors[id]=e.message}
      }
      return {values,errors}
    }
    function solve(out,key,target,mode='target'){
      const p=params.find(i=>i.id===key)
      check(p&&nodes.has(out)&&finite(target),'Select an equation, a variable and a number')
      let best=null,prev=null,before=null,steps=0
      const sample=x=>{
        const y=run({[key]:x}).values[out];steps++
        if(!finite(y))return null
        const cost=mode==='min'?y:mode==='max'?-y:Math.abs(y-target)
        if(!best||cost<best.cost||(cost===best.cost&&Math.abs(x-p.value)<Math.abs(best.x-p.value)))best={x,y,cost}
        return {x,y,cost}
      }
      sample(p.value)
      for(let i=0;i<=384;i++){
        const pt=sample(i===384?p.max:p.min+(p.max-p.min)*(i/384))
        if(pt&&prev&&before&&prev.cost<=pt.cost&&prev.cost<=before.cost&&(prev.cost<pt.cost||prev.cost<before.cost)&&steps<6000){
          let l=before.x,r=pt.x
          for(let j=0;j<70;j++){
            const a=sample(l+(r-l)/3),b=sample(r-(r-l)/3)
            if(!a||!b)break
            if(a.cost<b.cost)r=b.x;else l=a.x
          }
        }
        if(mode==='target'&&pt&&prev&&(pt.y-target)*(prev.y-target)<0&&steps<9000){
          let a=prev,b=pt
          for(let j=0;j<60;j++){
            const mid=sample(a.x+(b.x-a.x)/2);if(!mid||mid.cost===0)break
            if((mid.y<target)===(a.y<target))a=mid;else b=mid
          }
        }
        before=prev;prev=pt
      }
      check(best&& (mode!=='target'||best.cost<=1e-8*Math.max(1,Math.abs(target))),'No match found in this range')
      return best
    }
    return {run,solve,nodes,order}
  }
  M.studio={compile}
})(window.M)
