/* FRAME shared theme for episode pages */
(()=>{"use strict";
const KEY="frame_theme";
const normalise=value=>value==="light"?"light":"dark";
function applyTheme(value){
  const theme=normalise(value);
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;
  let meta=document.querySelector('meta[name="theme-color"]');
  if(!meta){meta=document.createElement("meta");meta.name="theme-color";document.head.appendChild(meta)}
  meta.content=theme==="light"?"#edf2ef":"#0b1117";
  const button=document.getElementById("theme-toggle");
  const icon=document.getElementById("theme-icon");
  if(button){
    const light=theme==="light";
    if(icon)icon.textContent=light?"☾":"☼";
    button.setAttribute("aria-label",light?"Switch to dark mode":"Switch to light mode");
    button.title=light?"Switch to dark mode":"Switch to light mode";
  }
}
let saved="dark";
try{saved=localStorage.getItem(KEY)||"dark"}catch{}
applyTheme(saved);
document.addEventListener("click",event=>{
  const button=event.target instanceof Element?event.target.closest("#theme-toggle"):null;
  if(!button)return;
  const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
  try{localStorage.setItem(KEY,next)}catch{}
  applyTheme(next);
});
window.addEventListener("storage",event=>{
  if(event.key===KEY)applyTheme(event.newValue||"dark");
});
document.addEventListener("DOMContentLoaded",()=>applyTheme(document.documentElement.dataset.theme));
})();