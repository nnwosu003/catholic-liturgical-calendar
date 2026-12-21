// No perpetual rAF or animation loop. A discrete press is immediate;
// auto-repeat can commit at most once per 30 Hz panel interval.
export const REPEAT_INTERVAL_MS=1000/30;
export function createRepeatGate(now=()=>performance.now()){
  let last=-Infinity;
  return {
    allow(repeat=false){
      const time=now();
      if(repeat&&time-last<REPEAT_INTERVAL_MS)return false;
      last=time;return true;
    },
    reset(){last=-Infinity;}
  };
}
