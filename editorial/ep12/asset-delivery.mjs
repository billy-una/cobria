// Adaptación de entrega: las URL documentales deben pasar por el Worker.
// El alojamiento puede priorizar archivos estáticos e ignorar run_worker_first.
import application from './application.js';
import aliases from './asset-aliases.js';
export * from './application.js';
export default {
 async fetch(request,env,ctx) {
  if(!env.ASSETS)return application.fetch(request,env,ctx);
  const assets=env.ASSETS;
  const mappedAssets={
   async fetch(input,init) {
    const original=new Request(input,init);
    const url=new URL(original.url);
    const alias=aliases[url.pathname];
    if(!alias)return assets.fetch(original);
    url.pathname=alias.storagePath;
    const response=await assets.fetch(new Request(url,original));
    const headers=new Headers(response.headers);
    headers.set('Content-Type',alias.mediaType);
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
   }
  };
  const response=await application.fetch(request,{...env,ASSETS:mappedAssets},ctx);
  const alias=aliases[new URL(request.url).pathname];
  if(alias?.mediaType.startsWith('text/html')&&response.status===200){
   const headers=new Headers(response.headers);
   // Impedir que la CDN modifique los lectores que se verifican por SHA-256.
   headers.set('Cache-Control','no-cache, no-transform');
   return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
  return response;
 }
};
