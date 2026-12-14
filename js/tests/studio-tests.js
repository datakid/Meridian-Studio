(()=>{
 const {compile,examples}=M.studio
 const check=(name,fn)=>{try{M.testResults.push({name,pass:!!fn()})}catch(e){M.testResults.push({name,pass:false,detail:e.message})}}
 const near=(a,b)=>Math.abs(a-b)<1e-6
 const rejects=fn=>{try{fn();return false}catch{return true}}
 function single(expr){return compile({title:'test',axis:{id:'x',label:'x',min:-10,value:2,max:10},inputs:[],lines:[{id:'y',label:'y',expr}]})}
 examples.forEach(m=>check(m.title+' · sweep',()=>{const model=compile(m);return Array.from({length:101},(_,i)=>model.run({[m.axis.id]:m.axis.min+i/100*(m.axis.max-m.axis.min)})).every(r=>!Object.keys(r.errors).length)}))
 for(const [expr,v] of Object.entries({'2x':4,'2(x+3)':10,'x(x+1)':6,'(x+1)(x-1)':3,'x² + x³':12,'sin(π/2)':1,'cos(pi)':-1,'tan(π/4)':1,'asin(1)':Math.PI/2,'acos(0)':Math.PI/2,'atan(1)':Math.PI/4,'cbrt(-8)':-2,'sign(-3)':-1,'expm1(log1p(x))':2,'if(x>0, x, 1/0)':2,'2e-3x':.004,'2^3^2':512,'-x²':-4,'15% × 40':6,'3 sin(pi/2)':3,'if(x=2 and x>0,1,0)':1}))check(expr,()=>near(single(expr).run().values.y,v))
 for(const expr of ['y+1','missing','constructor(1)','1 +','sin()','(2x','1 2'])check('Reject '+expr,()=>rejects(()=>single(expr)))
 for(const expr of ['1/0','sqrt(-1)','acos(2)','exp(999)'])check('Nonfinite '+expr,()=>single(expr).run().errors.y)
 check('Catch indirect cycles',()=>{const m=structuredClone(examples[0]);m.lines[0].expr='y';return rejects(()=>compile(m))})
 check('Forward references and zero rate',()=>compile(examples[1]).run({r:0}).values.b===0)
 check('Find break-even volume',()=>near(compile(examples[2]).solve('y','x',0).x,1500/18))
 check('Find break-even price',()=>near(compile(examples[2]).solve('y','P',0).x,24.5))
 check('Maximum area',()=>near(compile(examples[4]).solve('y','x',0,'max').y,400))
 check('Interior minimum',()=>near(single('(x-2.15)^2').solve('y','x',0,'min').x,2.15))
 check('Root without sign change',()=>near(single('(x-2.15)^2').solve('y','x',0).x,2.15))
 check('Endpoint',()=>single('x').solve('y','x',10).x===10)
 check('Discontinuous goal',()=>rejects(()=>single('if(x<1,0,2)').solve('y','x',1)))
 check('Asymptote',()=>rejects(()=>single('1/(x-1.1)').solve('y','x',0)))
 check('Outside range',()=>rejects(()=>single('x').solve('y','x',20)))
})()