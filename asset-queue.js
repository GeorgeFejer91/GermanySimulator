(function(root){
  'use strict';

  // Choose once so a resize never swaps an in-flight atlas or its reaction bank.
  const quality=root.location?.search?new URLSearchParams(root.location.search).get('quality'):null;
  const {hardwareConcurrency:cores,deviceMemory:memory}=root.navigator||{};
  const compact=!!root.location&&(quality==='low'||(quality!=='high'&&(
    (cores>0&&cores<=4&&(!memory||memory<=4))||(memory>0&&memory<=2)
  )));

  function createAssetQueue({concurrency=2,timeoutMs=30000,waitTimeoutMs=120000,isHidden=()=>false}={}){
    if(!Number.isInteger(concurrency)||concurrency<1||![timeoutMs,waitTimeoutMs].every(value=>Number.isFinite(value)&&value>0))throw new RangeError('Invalid asset queue limits');
    const pending=[];
    let active=0,backgroundActive=0;

    function pump(){
      while(active<concurrency&&pending.length){
        const urgent=pending.findIndex(job=>job.foreground);
        const ordinary=pending.findIndex(job=>!job.background);
        const index=urgent>=0?urgent:isHidden()?-1:ordinary>=0?ordinary:0;
        if(index<0)return;
        // Leave the second slot available for movement, dialogue and other
        // foreground work while large office textures stream on approach.
        if(compact&&backgroundActive&&pending[index].background&&urgent<0)return;
        const job=pending.splice(index,1)[0];
        clearTimeout(job.timer);job.started=true;active++;if(job.background)backgroundActive++;
        job.timer=setTimeout(()=>job.cancel(new DOMException('Asset execution deadline exceeded','TimeoutError')),timeoutMs);
        Promise.resolve().then(()=>{
          if(job.controller.signal.aborted)throw job.controller.signal.reason;
          return job.task({signal:job.controller.signal});
        }).then(value=>job.finish(true,value),error=>job.finish(false,error));
      }
    }

    // Once the player requests entry, let its existing jobs use both slots.
    // Leave running work, urgent requests and the original deadlines intact.
    function promote(group){
      if(!group)return;
      for(const job of pending)if(job.group===group)job.background=false;
      pump();
    }

    function enqueue(task,{foreground=false,background=false,group,signal}={}){
      if(typeof task!=='function')return Promise.reject(new TypeError('Asset task must be a function'));
      if(signal?.aborted)return Promise.reject(signal.reason);
      return new Promise((resolve,reject)=>{
        const controller=new AbortController();
        const job={task,foreground,background,group,controller,started:false,finished:false,timer:null};
        const abort=()=>job.cancel(signal.reason);
        job.finish=(succeeded,value)=>{
          if(job.finished)return;
          job.finished=true;clearTimeout(job.timer);signal?.removeEventListener('abort',abort);
          if(job.started){active--;if(job.background)backgroundActive--}
          else {const index=pending.indexOf(job);if(index>=0)pending.splice(index,1)}
          if(succeeded)resolve(value);else reject(value);
          pump();
        };
        job.cancel=reason=>{
          if(job.finished)return;
          controller.abort(reason);job.finish(false,reason);
        };
        job.timer=setTimeout(()=>job.cancel(new DOMException('Asset admission deadline exceeded','TimeoutError')),waitTimeoutMs);
        signal?.addEventListener('abort',abort,{once:true});
        pending.push(job);pump();
      });
    }

    return {enqueue,pump,promote,inspect:()=>({active,pending:pending.length})};
  }

  const api={createAssetQueue,compact,adaptive:quality!=='high'};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GermanyAssetQueue=api;
})(globalThis);
