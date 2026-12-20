(function(root){
  'use strict';

  // Choose once so a resize never swaps an in-flight atlas or its reaction bank.
  const quality=root.location?.search?new URLSearchParams(root.location.search).get('quality'):null;
  const {hardwareConcurrency:cores,deviceMemory:memory}=root.navigator||{};
  const compact=!!root.location&&(quality==='low'||(quality!=='high'&&(
    (cores>0&&cores<=4)||(memory>0&&memory<=4)||root.navigator?.connection?.saveData===true
  )));
  // Keep the installed artwork stable. Only newly admitted work and the
  // drawing buffer respond to slow play, at most twice between page loads.
  let pressure=0,slowFrames=0,frame=0;
  function observeFrame(dt,active){
    if(active)frame++;
    if(quality==='high'||pressure===2)return;
    if(!active||!(dt>0&&dt<=.5)){slowFrames=0;return}
    // First protect headroom around the 30 Hz target, then reduce again
    // only if frames still miss it. A steady 30 Hz screen stops at level 1.
    const late=dt>(pressure ? .035 : .028);
    slowFrames=late?slowFrames+Math.min(3,dt/.04):Math.max(0,slowFrames-.2);
    if(slowFrames>=(pressure?60:24)){
      slowFrames=0;pressure++;
      return true;
    }
  }

  function createAssetQueue({concurrency=2,timeoutMs=30000,waitTimeoutMs=120000,isHidden=()=>false}={}){
    if(!Number.isInteger(concurrency)||concurrency<1||![timeoutMs,waitTimeoutMs].every(value=>Number.isFinite(value)&&value>0))throw new RangeError('Invalid asset queue limits');
    const pending=[];
    let active=0,waitingForIdle=false,lastStreamFrame=null;

    function pump(idle=false){
      while(active<concurrency&&pending.length){
        const urgent=pending.findIndex(job=>job.foreground);
        if(urgent<0&&isHidden())return;
        const paced=compact||pressure>0;
        const ordinary=pending.findIndex(job=>!job.background&&(!paced||!job.streaming));
        const city=pending.findIndex(job=>!job.background);
        const index=urgent>=0?urgent:ordinary>=0?ordinary:city>=0?city:0;
        // Re-select at wakeup: a door request, cancellation or tab change
        // can supersede an idle job. Never reserve a slot while waiting.
        if(paced&&urgent<0&&ordinary<0){
          if(active)return;
          if(!idle&&(lastStreamFrame===null||lastStreamFrame===frame)){
            if(!waitingForIdle){
              waitingForIdle=true;
              const wake=()=>{waitingForIdle=false;pump(true)};
              if(root.requestIdleCallback)root.requestIdleCallback(wake,{timeout:32});
              else setTimeout(wake,16);
            }
            return;
          }
          lastStreamFrame=frame;idle=false;
        }
        const job=pending.splice(index,1)[0];
        clearTimeout(job.timer);job.started=true;active++;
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

    function enqueue(task,{foreground=false,background=false,streaming=false,group,signal}={}){
      if(typeof task!=='function')return Promise.reject(new TypeError('Asset task must be a function'));
      if(signal?.aborted)return Promise.reject(signal.reason);
      return new Promise((resolve,reject)=>{
        const controller=new AbortController();
        const job={task,foreground,background,streaming,group,controller,started:false,finished:false,timer:null};
        const abort=()=>job.cancel(signal.reason);
        job.finish=(succeeded,value)=>{
          if(job.finished)return;
          job.finished=true;clearTimeout(job.timer);signal?.removeEventListener('abort',abort);
          if(job.started)active--;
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

  const api={createAssetQueue,compact,adaptive:quality!=='high',observeFrame,get pressure(){return pressure}};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GermanyAssetQueue=api;
})(globalThis);
