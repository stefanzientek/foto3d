// Büste: Gesichtsmaske + Personenmaske -> geschlossener Kopf (Rückseite geschätzt)
{
const F=Math,raf=()=>new Promise(r=>setTimeout(r,20));
// Eingebettete Modelldateien statt Netzabruf ausliefern
const bytes=u=>{const n=String(u?.url||u).split('/').pop(),s=window.EMB?.[n];if(!s)return null;const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const of=window.fetch;window.fetch=function(u,o){const a=bytes(u);return a?Promise.resolve(new Response(a,{headers:{'content-type':/wasm$/.test(u)?'application/wasm':'application/octet-stream'}})):of.call(this,u,o)};
const XO=XMLHttpRequest.prototype.open,XS=XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open=function(m,u,...r){this._e=bytes(u);return this._e?undefined:XO.call(this,m,u,...r)};
XMLHttpRequest.prototype.send=function(b){if(!this._e)return XS.call(this,b);const a=this._e.buffer;for(const[k,v]of[['status',200],['readyState',4],['response',a]])Object.defineProperty(this,k,{value:v});setTimeout(()=>{const e={type:'load',loaded:a.byteLength,total:a.byteLength};this.onprogress?.(e);this.onload?.(e);this.onreadystatechange?.(e)},0)};
const js=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(Error('load '+u));document.head.append(s)});
let fm,sg,fres,sres;
async function init(say){if(sg)return;
 say('Lade Gesichtserkennung (einmalig, etwa 14 MB) …');await js('face_data.js');await js('face_mesh.js');
 if(!fm){fm=new FaceMesh({locateFile:f=>f});fm.setOptions({maxNumFaces:1,refineLandmarks:false,staticImageMode:true,minDetectionConfidence:.4});fm.onResults(r=>fres=r);await fm.initialize()}
 say('Lade Umrisserkennung (einmalig, etwa 9 MB) …');await js('seg_data.js');await js('selfie_segmentation.js');
 const g=new SelfieSegmentation({locateFile:f=>f});g.setOptions({modelSelection:0});g.onResults(r=>{const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(r.segmentationMask,0,0,256,256);sres=c});await g.initialize();sg=g}
const cut=(src,x,y,w,h,W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#777';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.drawImage(src,-x*W/w,-y*H/h,src.width*W/w,src.height*H/h);return c};
function blur(a,w,h,r){if(r<1)return a.slice();let t=new Float32Array(a.length);a=a.slice();for(let p=0;p<2;p++)for(const hor of[1,0]){const N=hor?h:w,M=hor?w:h,st=hor?1:w,ln=hor?w:1;for(let n=0;n<N;n++){const b=n*ln,at=k=>a[b+F.max(0,F.min(M-1,k))*st];let s=0;for(let k=-r;k<=r;k++)s+=at(k);for(let k=0;k<M;k++){t[b+k*st]=s/(2*r+1);s+=at(k+r+1)-at(k-r)}}[a,t]=[t,a]}return a}
// Aufblasen: laplace(u) = -c, u=0 am Umriss, unten offen (Neumann)
function inflate(m,w,h,c,fix,val){const u=new Float32Array(w*h);for(let i=0;i<u.length;i++)if(fix&&fix[i])u[i]=val[i];const o=1.96;for(let k=0;k<500;k++)for(let j=0;j<h;j++)for(let x=0,i=j*w;x<w;x++,i++){if(!m[i]||(fix&&fix[i]))continue;const l=x?u[i-1]:0,r=x<w-1?u[i+1]:0,t=j?u[i-w]:0,b=j<h-1?u[i+w]:u[i];u[i]+=o*((l+r+t+b+c)/4-u[i])}return u}

// Schritt 1: Foto auswerten -> Merkmale
async function analyse(src,say){await init(say);say('Suche das Gesicht …');await raf();fres=null;
 await fm.send({image:src});const L=fres?.multiFaceLandmarks?.[0];if(!L)return null;
 const P=L.map(p=>[p.x*src.width,p.y*src.height,p.z*src.width]),fw=F.hypot(P[454][0]-P[234][0],P[454][1]-P[234][1],P[454][2]-P[234][2]),fh=F.hypot(P[152][0]-P[10][0],P[152][1]-P[10][1]),cx=(P[234][0]+P[454][0])/2;
 const W=fw*2,x0=cx-W/2,y0=P[10][1]-fh*.62,H=fh*2.15;
 say('Trenne Kopf und Hintergrund …');await raf();const S=F.max(W,H),sx=cx-S/2;await sg.send({image:cut(src,sx,y0,S,S,512,512)});
 return{src,P,fw,fh,x0,y0,W,H,S,sx,mask:sres}}
// Schritt 2: Merkmale -> Dreiecksnetz
function build(A,o){const w=o.n,cs=A.W/w;let h=F.round(A.H/cs);const N=w*h;
 const mc=cut(A.mask,(A.x0-A.sx)/A.S*256,0,A.W/A.S*256,A.H/A.S*256,w,h).getContext('2d'),raw=A.mask.getContext('2d').getImageData(0,0,256,256).data;
 let soft=new Float32Array(N);const samp=(x,y)=>{x=F.max(0,F.min(254.99,x));y=F.max(0,F.min(254.99,y));const a=x|0,b=y|0,p=x-a,q=y-b,v=(i,j)=>F.min(raw[4*(j*256+i)],raw[4*(j*256+i)+3])/255;return(v(a,b)*(1-p)+v(a+1,b)*p)*(1-q)+(v(a,b+1)*(1-p)+v(a+1,b+1)*p)*q};
 for(let j=0,i=0;j<h;j++)for(let x=0;x<w;x++,i++)soft[i]=samp((A.x0+(x+.5)*cs-A.sx)/A.S*256,(j+.5)*cs/A.S*256);
 // Gesichtstiefe rastern
 const zE=(A.P[234][2]+A.P[454][2])/2,G=A.P.map(p=>[(p[0]-A.x0)/cs-.5,(p[1]-A.y0)/cs-.5,(zE-p[2])/cs+A.fw/cs*.04]),fd=new Float32Array(N).fill(-1e9),T=window.FACEMESH_TESSELATION;
 for(let k=0;k<T.length;k+=3){const a=G[T[k][0]],b=G[T[k+1][0]],c=G[T[k+2][0]],D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(F.abs(D)<1e-6)continue;
  for(let y=F.max(0,F.ceil(F.min(a[1],b[1],c[1])));y<=F.min(h-1,F.max(a[1],b[1],c[1]));y++)for(let x=F.max(0,F.ceil(F.min(a[0],b[0],c[0])));x<=F.min(w-1,F.max(a[0],b[0],c[0]));x++){const p=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/D,q=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/D,r=1-p-q;if(p<-.001||q<-.001||r<-.001)continue;const i=y*w+x;fd[i]=F.max(fd[i],p*a[2]+q*b[2]+r*c[2])}}
 for(let i=0;i<N;i++)if(fd[i]>-1e8)soft[i]=1;
 // Unterkante: letzte Zeile mit Hals
 const chin=F.round(G[152][1]),mx=F.round((G[234][0]+G[454][0])/2),q=F.round(w*.12);let last=chin;for(let j=chin;j<h;j++){let s=0;for(let x=mx-q;x<=mx+q;x++)s+=soft[j*w+x];if(s<(2*q+1)*.7)break;last=j}
 h=F.max(chin+2,last-F.round(w*.02));const n=w*h;soft=blur(soft.subarray(0,n),w,h,F.max(1,F.round(w/110)));
 const lim=w*.46,m=new Uint8Array(n);for(let j=0,i=0;j<h;j++)for(let x=0;x<w;x++,i++){soft[i]=F.min(soft[i],.5+(lim-F.abs(x-w/2+.5))*.2);if(j<2)soft[i]=0}
 // nur die Fläche behalten, die am Gesicht hängt
 {const st=[F.round(G[1][1])*w+F.round(G[1][0])];m[st[0]]=1;while(st.length){const i=st.pop(),x=i%w;for(const k of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(k>=0&&k<n&&!m[k]&&soft[k]>.5){m[k]=1;st.push(k)}}for(let i=0;i<n;i++)if(!m[i]&&soft[i]>.5)soft[i]=.3}
 // Gesicht innen festhalten, Rand weich übergehen lassen
 const isF=new Float32Array(n);for(let i=0;i<n;i++)isF[i]=fd[i]>-1e8?1:0;const ib=blur(isF,w,h,F.max(1,F.round(w/60))),fix=new Uint8Array(n),val=new Float32Array(n);for(let i=0;i<n;i++)if(isF[i]&&ib[i]>.97){fix[i]=1;val[i]=F.max(1,fd[i])**2}
 const uf=inflate(m,w,h,2.6,fix,val),ub=inflate(m,w,h,4.2);
 let zf=new Float32Array(n),zb=new Float32Array(n);for(let i=0;i<n;i++){zf[i]=F.sqrt(F.max(0,uf[i]));zb[i]=F.sqrt(F.max(0,ub[i]))}
 const zs=blur(zf,w,h,F.max(1,F.round(w/90)));for(let i=0;i<n;i++){const t=F.max(0,F.min(1,(ib[i]-.75)/.24));zf[i]=m[i]?zs[i]*(1-t)+zf[i]*t:0}
 // Feinzeichnung aus dem Foto
 const pd=cut(A.src,A.x0,A.y0,A.W,h*cs,w,h).getContext('2d').getImageData(0,0,w,h).data,l=new Float32Array(n);for(let i=0;i<n;i++)l[i]=(.299*pd[4*i]+.587*pd[4*i+1]+.114*pd[4*i+2])/255;
 const l1=blur(l,w,h,w>150?1:0),l2=blur(l,w,h,F.round(w/28)),sb=blur(soft,w,h,F.round(w/60)),amp=w*.055*o.detail;
 for(let i=0;i<n;i++)if(m[i]){const e=F.max(0,F.min(1,(sb[i]-.72)/.25)),v=l1[i]-l2[i];zf[i]=F.max(.6,zf[i]+amp*e*F.tanh(v*5)/1.6)}
 // Sockel
 const ph=F.round(w*.09);let bl=w,br=0,zf0=0,zb0=0;for(let x=0;x<w;x++){const i=(h-1)*w+x;if(m[i]){bl=F.min(bl,x);br=F.max(br,x);zf0=F.max(zf0,zf[i]);zb0=F.max(zb0,zb[i])}}
 const pad=3,pcx=(bl+br)/2,pcz=(zf0-zb0)/2,pa=(br-bl)/2+1,pc=(zf0+zb0)/2+2;let zF=0,zB=0;for(let i=0;i<n;i++){zF=F.max(zF,zf[i]);zB=F.max(zB,zb[i])}
 const X=w+2*pad,Y=h+ph+2*pad,oz=F.ceil(F.max(zB,pc-pcz))+pad,Z=F.ceil(F.max(zF,pc+pcz))+oz+pad,f=new Float32Array(X*Y*Z).fill(-1);
 for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const u=x-pad,j=y-pad,ins=u>=0&&u<w&&j>=0&&j<h,i=j*w+u;const pl=o.base&&j>=h-1&&j<h+ph,b=(y*X+x)*Z;
  if(!ins&&!pl)continue;const k=ins?(soft[i]-.5)*5:-1,px=F.abs((u-pcx)/pa);
  for(let z=0;z<Z;z++){const d=z-oz;let v=ins?F.min(zf[i]-d,d+zb[i],k):-1;if(pl){const s=(1-F.pow(px**6+F.abs((d-pcz)/pc)**6,1/6))*pa;v=F.max(v,s)}f[b+z]=v<-1?-1:v>1?1:v===0?-1e-4:v}}
 // Surface Nets
 const V=[],I=[],id=new Int32Array(X*Y*Z).fill(-1),sX=Z,sY=X*Z,C=[0,1,sX,sX+1,sY,sY+1,sY+sX,sY+sX+1],Ed=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let y=0;y<Y-1;y++)for(let x=0;x<X-1;x++)for(let z=0,b=(y*X+x)*Z;z<Z-1;z++,b++){let c=0;for(let k=0;k<8;k++)if(f[b+C[k]]>0)c++;if(!c||c===8)continue;let a=0,p=0,q=0,r=0;for(const[s,t]of Ed){const fs=f[b+C[s]],ft=f[b+C[t]];if(fs>0===ft>0)continue;const g=fs/(fs-ft),e=k=>[k>>1&1,k>>2,k&1],S=e(s),E=e(t);p+=S[0]+(E[0]-S[0])*g;q+=S[1]+(E[1]-S[1])*g;r+=S[2]+(E[2]-S[2])*g;a++}
  id[b]=V.length/3;V.push(x+p/a,Y-(y+q/a),z+r/a)}
 const Q=(a,b,c,d,s)=>s?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c);
 for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++)for(let z=1,b=(y*X+x)*Z+1;z<Z-1;z++,b++){const s=f[b]>0;if(s!==f[b+sX]>0)Q(id[b-sY-1],id[b-1],id[b],id[b-sY],!s);if(s!==f[b+sY]>0)Q(id[b-sX-1],id[b-sX],id[b],id[b-1],!s);if(s!==f[b+1]>0)Q(id[b-sX-sY],id[b-sY],id[b],id[b-sX],!s)}
 smooth(V,I,ph+pad+3);
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<V.length;i++){lo[i%3]=F.min(lo[i%3],V[i]);hi[i%3]=F.max(hi[i%3],V[i])}
 return{V:new Float32Array(V),I:new Uint32Array(I),lo,hi}}
// Treppenstufen an den Kopfseiten glätten (Gesicht und Sockel bleiben)
function smooth(V,I,y0){const n=V.length/3,nz=new Float32Array(n),nl=new Float32Array(n*3);for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,u=[V[b]-V[a],V[b+1]-V[a+1],V[b+2]-V[a+2]],v=[V[c]-V[a],V[c+1]-V[a+1],V[c+2]-V[a+2]],N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of[a,b,c])for(let e=0;e<3;e++)nl[q+e]+=N[e]}
 let W=new Float32Array(n);for(let i=0;i<n;i++){nz[i]=nl[3*i+2]/(F.hypot(nl[3*i],nl[3*i+1],nl[3*i+2])||1);W[i]=V[3*i+1]<y0?0:F.max(0,F.min(1,(.62-nz[i])/.3))}
 const S=new Float32Array(n*3),c=new Float32Array(n),each=fn=>{for(let k=0;k<I.length;k+=3)for(let e=0;e<3;e++)fn(I[k+e],I[k+(e+1)%3])};
 for(let r=0;r<4;r++){const t=new Float32Array(n);c.fill(0);each((a,b)=>{t[a]+=W[b];c[a]++});for(let i=0;i<n;i++)W[i]=V[3*i+1]<y0?0:(W[i]+t[i]/c[i])/2}
 for(let r=0;r<24;r++){S.fill(0);c.fill(0);each((a,b)=>{for(let e=0;e<3;e++)S[3*a+e]+=V[3*b+e];c[a]++});for(let i=0;i<n;i++)for(let e=0;e<3;e++)V[3*i+e]+=.6*W[i]*(S[3*i+e]/c[i]-V[3*i+e])}}
function vol({V,I}){let s=0;for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;s+=V[a]*(V[b+1]*V[c+2]-V[b+2]*V[c+1])-V[a+1]*(V[b]*V[c+2]-V[b+2]*V[c])+V[a+2]*(V[b]*V[c+1]-V[b+1]*V[c])}return s/6}
// STL in mm, aufrecht (z oben)
function stl({V,I,lo,hi},mm){const s=mm/(hi[1]-lo[1]),n=I.length/3,b=new ArrayBuffer(84+50*n),d=new DataView(b),p=k=>[(V[3*k]-lo[0])*s,(hi[2]-V[3*k+2])*s,(V[3*k+1]-lo[1])*s];d.setUint32(80,n,true);let o=84;
 for(let t=0;t<n;t++){const a=p(I[3*t]),e=p(I[3*t+1]),c=p(I[3*t+2]),u=[0,1,2].map(k=>e[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]);let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=F.hypot(...N)||1;for(const q of[N[0]/l,N[1]/l,N[2]/l,...a,...e,...c]){d.setFloat32(o,q,true);o+=4}o+=2}return b}
window.Bust={analyse,build,stl,vol};
}
