"use strict";
const status=document.getElementById("copy-status");
for(const button of document.querySelectorAll("[data-copy]")){
 const field=document.getElementById(button.dataset.copy);
 if(!(field instanceof HTMLInputElement))continue;
 button.hidden=false;
 button.addEventListener("click",async()=>{
  try{
   if(!navigator.clipboard||!navigator.clipboard.writeText)throw new Error("Clipboard unavailable");
   await navigator.clipboard.writeText(field.value);
   status.textContent="幻境コード "+field.value+" をコピーしました。";
  }catch{
   field.focus();field.select();field.setSelectionRange(0,field.value.length);
   status.textContent="コードを選択しました。端末のコピー操作でコピーしてください。";
  }
 });
}
