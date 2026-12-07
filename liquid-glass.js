/* FRAME Liquid Glass pointer glare — delegated, desktop + touch */
(()=>{"use strict";
const selector=".glass,.liquid-glass-panel,.liquid-glass-card,.liquid-glass-pill";
let mouseGlass=null,touchGlass=null,pointerId=null;
const find=t=>t instanceof Element?t.closest(selector):null;
function light(el,e){if(!el)return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;const x=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100));const y=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));el.style.setProperty("--mouse-x",x+"%");el.style.setProperty("--mouse-y",y+"%");el.style.setProperty("--glare-opacity","1")}
function reset(el){if(el)el.style.setProperty("--glare-opacity","0")}
document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){const el=find(e.target);if(mouseGlass&&mouseGlass!==el)reset(mouseGlass);mouseGlass=el;if(el)light(el,e);return}if(pointerId===e.pointerId&&touchGlass)light(touchGlass,e)},{passive:true});
document.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;const el=find(e.target);if(!el)return;touchGlass=el;pointerId=e.pointerId;light(el,e);el.classList.add("is-pressed")},{passive:true});
function release(e){if(pointerId!==e.pointerId)return;reset(touchGlass);if(touchGlass)touchGlass.classList.remove("is-pressed");touchGlass=null;pointerId=null}
document.addEventListener("pointerup",release,{passive:true});document.addEventListener("pointercancel",release,{passive:true});
document.addEventListener("pointerout",e=>{if(e.pointerType!=="mouse")return;const el=find(e.target);if(!el||el.contains(e.relatedTarget))return;reset(el);if(mouseGlass===el)mouseGlass=null},{passive:true});
})();