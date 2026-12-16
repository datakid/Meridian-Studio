self.window=self
importScripts('util.js','formula.js','studio.js')
self.onmessage=({data:{model,args}})=>{
 try{self.postMessage({result:M.studio.compile(model).solve(...args)})}
 catch(e){self.postMessage({error:e.message})}
}