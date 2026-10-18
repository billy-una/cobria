"use client";

import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [failed,setFailed]=useState(false);
  async function copy() {
    setFailed(false);
    try{await navigator.clipboard.writeText(code);setCopied(true);window.setTimeout(()=>setCopied(false),1800);}
    catch{setCopied(false);setFailed(true);}
  }
  return <div className="manual-code">
    <div><span>Código o comando</span><button type="button" onClick={copy} aria-label="Copiar ejemplo de código">{copied ? "Copiado" : "Copiar"}</button></div>
    <pre><code>{code}</code></pre>
    <div className="copy-toast" role="status" aria-live="polite" data-visible={copied||failed}>{failed?'No se pudo copiar. Seleccione el código y cópielo manualmente.':copied?'Código copiado al portapapeles':''}</div>
  </div>;
}
