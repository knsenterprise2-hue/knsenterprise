(function(){
  var lock=document.getElementById("lock"), pw=document.getElementById("pw"), btn=document.getElementById("open"), msg=document.getElementById("msg");
  async function open(){
    var p=pw.value.trim(); if(!p) return;
    msg.textContent="Opening...";
    try{
      var b64=(window.ENC1||"")+(window.ENC2||"")+(window.ENC3||"");
      var bin=Uint8Array.from(atob(b64),function(c){return c.charCodeAt(0)});
      var salt=bin.slice(0,16), iv=bin.slice(16,28), tag=bin.slice(28,44), data=bin.slice(44);
      var km=await crypto.subtle.importKey("raw", new TextEncoder().encode(p), "PBKDF2", false, ["deriveKey"]);
      var key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:salt,iterations:150000,hash:"SHA-256"}, km, {name:"AES-GCM",length:256}, false, ["decrypt"]);
      var buf=new Uint8Array(data.length+tag.length); buf.set(data); buf.set(tag, data.length);
      var plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:iv,tagLength:128}, key, buf);
      var bytes=new Uint8Array(plain), s="";
      for(var i=0;i<bytes.length;i+=0x8000) s+=String.fromCharCode.apply(null, bytes.subarray(i,i+0x8000));
      window.PORTRAIT_SRC="data:image/jpeg;base64,"+btoa(s);
      lock.remove();
      var a=document.createElement("script");
      a.src="https://cdn.jsdelivr.net/gh/aiwithaarzoo/animated-ASCII-portrait@main/animated-ascii.js";
      a.onload=function(){ var l=document.createElement("script"); l.src="love-intro.js"; document.head.appendChild(l); };
      document.head.appendChild(a);
    }catch(e){ msg.textContent="Wrong password. Try again."; }
  }
  btn.addEventListener("click", open);
  pw.addEventListener("keydown", function(e){ if(e.key==="Enter") open(); });
  try{ pw.focus(); }catch(e){}
})();
