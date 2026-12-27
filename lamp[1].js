// Leuchtkugel und Leuchtwürfel: außen glatt, Bild als Wandstärke auf der Innenseite
{
const M=Math,TMIN=.8,TMAX=3,LID=1.2,RIM=2.4;
// pics: Liste von Funktionen (u,v)->0..1 (1 = dick/dunkel), u nach rechts, v nach unten
function make(o){const V=[],I=[],pv=[],pt=[],add=(x,y,z)=>(V.push(x,y,z),V.length/3-1),tri=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)I.push(a,b,c)};
 const mo=o.motif,mh=o.mh||0,n=o.pics.length,th=v=>TMIN+v*(TMAX-TMIN),out=[],inn=[];let C,top,ceil,H;
 const inner=(x,y,z,X,Y,Z,t)=>{const i=add(x,y,z);pv.push(X,Y,Z);pt.push(t);return i};
 if(o.kind==='cube'){const A=o.size,a=A/2-TMAX,N=M.round(2*a/o.step),R=M.round((A-LID)/o.step),fr=M.max(1,M.round(1.5/o.step));H=A;C=4*(N+2);
  const rot=(f,x,d)=>f===0?[x,d]:f===1?[d,-x]:f===2?[-x,-d]:[-d,x];
  const lift=(c,j)=>mo?mh*mo(c/N,1-j/R):0,ys=[];if(mo)for(let j=0;j<=R;j++)ys.push((A-LID)*j/R);else ys.push(0);ys.push(A);
  for(let j=0;j<ys.length;j++){const y=ys[j],r=[];for(let f=0;f<4;f++){for(let c=0;c<=N;c++){const p=rot(f,-a+2*a*c/N,A/2+(j<ys.length-1?lift(c,j):0));r.push(add(p[0],y,p[1]))}const p=rot(f,A/2,A/2);r.push(add(p[0],y,p[1]))}out.push(r)}
  const off=V.length/3;
  for(let j=0;j<=R;j++){const y=(A-LID)*j/R,r=[];for(let f=0;f<4;f++){const pic=o.pics[f%n];for(let c=0;c<=N;c++){if(c===0&&f>0){r.push(r[r.length-1]);continue}if(c===N&&f===3){r.push(r[0],r[0]);continue}
    const edge=c<fr||c>N-fr||j<fr||j>R-fr,t=c===0||c===N?TMAX:edge?TMAX:th(pic((c-fr)/(N-2*fr),1-(j-fr)/(R-2*fr))),x=-a+2*a*c/N,p=rot(f,x,A/2-t+lift(c,j)),e=c===0?-A/2:c===N?A/2:x,q=rot(f,e,A/2);r.push(inner(p[0],y,p[1],q[0],y*A/(A-LID),q[1],t));if(c===N)r.push(r[r.length-1])}}inn.push(r)}
  top=add(0,A,0);ceil=add(0,A-LID,0);build(off,A)}
 else{const R=o.size/2,t0=M.asin(o.hole/o.size),y0=-R*M.cos(t0),rc=o.hole/2-RIM,span=M.PI-t0;H=R-y0;C=4*M.round(2*M.PI*R/o.step/4);const Rn=M.round(span*R/o.step),On=mo?Rn:M.max(48,M.round(Rn/5)),pi=2*M.PI/n,hw=M.min(pi/2*.97,1.05);
  const lift=(l,lat)=>{if(!mo)return 0;const d=l-M.round(l/pi)*pi,x=d*M.cos(lat)/hw/2+.5,y=.5-(lat-.04)/hw/2;return x<0||x>1||y<0||y>1?0:mh*mo(x,y)};
  const cs=[],sn=[];for(let c=0;c<C;c++){cs.push(M.cos(c/C*2*M.PI));sn.push(M.sin(c/C*2*M.PI))}
  for(let j=0;j<On;j++){const k=t0+span*j/On,r=[];for(let c=0;c<C;c++){const q=R+(j?lift(c/C*2*M.PI,k-M.PI/2):0),s=M.sin(k)*q;r.push(add(s*sn[c],-M.cos(k)*q-y0,s*cs[c]))}out.push(r)}
  const off=V.length/3;
  for(let j=0;j<Rn;j++){const k=t0+span*j/Rn,s=M.sin(k),y=-M.cos(k),lat=k-M.PI/2,r=[];for(let c=0;c<C;c++){let l=c/C*2*M.PI,f=M.round(l/pi),d=l-f*pi;f%=n;const dx=d*M.cos(lat),dy=lat-.04,q=M.hypot(dx,dy)/hw,bg=.5;let v=bg;if(q<1){const e=M.max(0,M.min(1,(1-q)/.12)),g=e*e*(3-2*e);v=bg+(o.pics[f](dx/hw/2+.5,.5-dy/hw/2)-bg)*g}
    const t=th(v),ri=R-t+(j?lift(c/C*2*M.PI,lat):0);let Y=y*ri-y0,S=s*ri;if(!j)Y=0;if(!j||(k<M.PI/2&&S<rc))S=rc;r.push(inner(S*sn[c],Y,S*cs[c],s*R*sn[c],y*R-y0,s*R*cs[c],t))}inn.push(r)}
  top=add(0,H,0);ceil=add(0,H-th(.5),0);build(off,H)}
 function build(off,h){const wall=(g,s)=>{for(let j=0;j<g.length-1;j++)for(let c=0;c<C;c++){const e=(c+1)%C,a=g[j][c],b=g[j][e],d=g[j+1][e],f=g[j+1][c];if(s){tri(a,b,d);tri(a,d,f)}else{tri(a,d,b);tri(a,f,d)}}};
  wall(out,1);const i0=I.length;wall(inn,0);const L=out[out.length-1],K=inn[inn.length-1],i1=I.length;
  for(let c=0;c<C;c++){const e=(c+1)%C;tri(top,L[c],L[e]);tri(out[0][e],out[0][c],inn[0][c]);tri(out[0][e],inn[0][c],inn[0][e])}
  const i2=I.length;for(let c=0;c<C;c++)tri(ceil,K[(c+1)%C],K[c]);
  // Vorschau: Innenraster auf die Außenhaut gelegt, nach außen gerichtet
  pv.push(0,h,0);pt.push(o.kind==='cube'?LID:th(.5));const cp=pt.length-1,P=[];for(const[s,e]of[[i0,i1],[i2,I.length]])for(let k=s;k<e;k+=3){const m=q=>I[q]===ceil?cp:I[q]-off;P.push(m(k),m(k+2),m(k+1))}make.p=P}
 return{V,I,H,pv:new Float32Array(pv),pt,pi:new Uint32Array(make.p),inside:o.kind==='cube'?o.size-2*TMAX:o.hole-2*RIM}}
function stl(m,flip){const n=m.I.length/3,b=new ArrayBuffer(84+50*n),d=new DataView(b),V=m.V;d.setUint32(80,n,true);let o=84;const p=k=>flip==='raw'?[V[3*k],V[3*k+1],V[3*k+2]]:flip?[V[3*k],V[3*k+2],m.H-V[3*k+1]]:[V[3*k],-V[3*k+2],V[3*k+1]];
 for(let t=0;t<n;t++){const a=p(m.I[3*t]),e=p(m.I[3*t+1]),c=p(m.I[3*t+2]),u=[0,1,2].map(k=>e[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=M.hypot(...N)||1;for(const q of[N[0]/l,N[1]/l,N[2]/l,...a,...e,...c]){d.setFloat32(o,q,true);o+=4}o+=2}return b}
// Sockel: Platte mit LED-Mulde, Kabelrinne nach hinten (+y) und Haltering. Maße in mm, z nach oben
const FL=3,PL=9;
function base(o,THREE){const cube=o.kind==='cube',half=cube?o.size/2+4:o.hole/2+8,rim=o.inside/2-.3,led=o.led/2+.5,w=M.min(o.cable/2,led-1),rh=cube?4:3;
 // offene Kontur gegen den Uhrzeigersinn, von (-w, oben) nach (w, oben)
 const line=(sq,h,r)=>{const P=[];if(sq){P.push([-w,h]);for(const[x,y,a]of[[-1,1,.5],[-1,-1,1],[1,-1,1.5],[1,1,2]])for(let k=0;k<=8;k++){const t=(a+k/16)*M.PI;P.push([x*(h-r)+r*M.cos(t),y*(h-r)+r*M.sin(t)])}if(w)P.push([w,h])}else{const a=M.asin(w/h),n=128;for(let k=0;k<(w?n+1:n);k++){const t=M.PI/2+a+(2*M.PI-2*a)*k/n;P.push([h*M.cos(t),h*M.sin(t)])}}return P};
 const v=P=>P.map(q=>new THREE.Vector2(...q)),ext=(A,B,z,h)=>{let S;if(!B)S=new THREE.Shape(v(A));else if(w)S=new THREE.Shape(v([...A,...B.slice().reverse()]));else{S=new THREE.Shape(v(A));S.holes.push(new THREE.Path(v(B)))}const g=new THREE.ExtrudeGeometry(S,{depth:h,bevelEnabled:false,curveSegments:1});g.translate(0,0,z);return(g.index?g.toNonIndexed():g).attributes.position.array};
 const w0=w,full=(()=>{const P=line(cube,half,6);return P})(),parts=[ext(full,null,0,FL),ext(line(cube,half,6),line(false,led),FL-.2,PL-FL+.2),ext(line(cube,rim,1.5),line(cube,rim-2,1),PL-.2,rh+.2)];
 const out=new Float32Array(parts.reduce((a,b)=>a+b.length,0));let k=0;for(const q of parts){out.set(q,k);k+=q.length}return{pos:out,w:2*half,h:PL+rh,top:PL,parts}}
function soup(P){const n=P.length/9;return stl({V:P,I:Uint32Array.from({length:n*3},(_,i)=>i),H:0},'raw')}
globalThis.Lamp={make,stl,TMIN,base,soup};
}
