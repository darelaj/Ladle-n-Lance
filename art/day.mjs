import fs from 'fs';
// Turns the night pictures around the board into day: same shapes, other light. Run by build_day.py, which hands it
// raw RGB. The local light is divided out (so lamp pools vanish), the rest is lifted, and the dark around the place
// becomes the sky in flat bands; the game draws the same bands past the picture's edge (SKY_BANDS in scenery.ts).
const [W,H]=process.argv.slice(3,5).map(Number),N=W*H,DIR=process.argv[2];
const SKY=[[150,200,226],[212,232,232]];
function blur1(a,r){ // 3 box passes
  let s=Float32Array.from(a),t=new Float32Array(N);
  for(let k=0;k<3;k++){
    for(let y=0;y<H;y++){let v=0;const o=y*W;for(let i=-r;i<=r;i++)v+=s[o+Math.min(W-1,Math.max(0,i))];
      for(let x=0;x<W;x++){t[o+x]=v/(2*r+1);v+=s[o+Math.min(W-1,x+r+1)]-s[o+Math.max(0,x-r)];}}
    for(let x=0;x<W;x++){let v=0;for(let i=-r;i<=r;i++)v+=t[Math.min(H-1,Math.max(0,i))*W+x];
      for(let y=0;y<H;y++){s[y*W+x]=v/(2*r+1);v+=t[Math.min(H-1,y+r+1)*W+x]-t[Math.max(0,y-r)*W+x];}}
  } return s;}
function day(name,o={}){
  const {mean=.47,keep=.4,sat=1.05,tol=2.2,mask=true,maxBg=75,cast=.45,r=45,seeds=[],fogFrom=0,auto=0,autoY=330,floodY=H,boxes=[]}=o;
  const b=fs.readFileSync(`${DIR}/${name}.rgb`); const g=new Float32Array(N);
  for(let i=0;i<N;i++)g[i]=(b[3*i]+b[3*i+1]+b[3*i+2])/3;
  const gb=blur1(g,1), m=new Uint8Array(N);
  // where laundry hangs in the sky: keyed by colour, pixel by pixel, instead of by flatness
  const inBox=(x,y)=>boxes.some(([x0,y0,x1,y1])=>x>=x0&&x<x1&&y>=y0&&y<y1);
  if(mask){const ok=i=>{const x=i%W,y=i/W|0;if(inBox(x,y)){const [R,G,B]=b.subarray(3*i,3*i+3);return g[i]<86&&B-G>8&&B-G>G-R;}if(gb[i]>maxBg)return false;
      const dx=x>1&&x<W-2?gb[i+2]-gb[i-2]:0,dy=y>1&&y<H-2?gb[i+2*W]-gb[i-2*W]:0;return Math.abs(dx)+Math.abs(dy)<tol;};
    const q=[];const push=i=>{if(i<floodY*W&&!m[i]&&ok(i)){m[i]=1;q.push(i);}};
    for(let x=0;x<W;x++){push(x);push((H-1)*W+x);}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1);}
    for(const [x,y] of seeds)for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++)push((y+j)*W+x+k);
    while(q.length){const i=q.pop(),x=i%W;if(x)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<N-W)push(i+W);}
    if(auto){const vis=new Uint8Array(N),lo=i=>i<autoY*W&&!m[i]&&!vis[i]&&gb[i]<auto&&ok(i);
      for(let a=0;a<autoY*W;a++)if(lo(a)){const st=[a],isl=[];vis[a]=1;while(st.length){const i=st.pop();isl.push(i);for(const j of [i-1,i+1,i-W,i+W])if(j>=0&&lo(j)){vis[j]=1;st.push(j);}}
        if(isl.length>450)for(const i of isl)m[i]=1;}}
    const seen=new Uint8Array(N);for(let a=0;a<N;a++)if(!m[a]&&!seen[a]){const st=[a],isl=[];seen[a]=1;
      while(st.length){const i=st.pop(),x=i%W;isl.push(i);for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W,i-W-1,i+W+1,i-W+1,i+W-1])if(j>=0&&j<N&&!m[j]&&!seen[j]){seen[j]=1;st.push(j);}}
      if(isl.length<900&&!isl.some(i=>inBox(i%W,i/W|0)))for(const i of isl)m[i]=1;}
    for(let k=0;k<3;k++){const c=m.slice();for(let i=W;i<N-W;i++)if(!c[i]&&!inBox(i%W,i/W|0)&&(c[i-1]||c[i+1]||c[i-W]||c[i+W]))m[i]=1;}}
  const fog=new Float32Array(N);
  if(fogFrom){for(let i=0;i<N;i++){const y=i/W|0;if(y<fogFrom)continue;const u=b[3*i+2]-(b[3*i]+b[3*i+1])/2;fog[i]=Math.min(1,Math.max(0,(u-8)/22));}
    const f=blur1(fog,2);for(let i=0;i<N;i++)fog[i]=m[i]?0:f[i]*.62;}
  const w=Float32Array.from(m,v=>1-v), bw=blur1(w,r);
  const X=[0,1,2].map(c=>{const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=(b[3*i+c]/255)**2.2;return a;});
  const loc=X.map(a=>blur1(a.map((v,i)=>v*w[i]),r).map((v,i)=>v/(bw[i]+1e-4)));
  let gl=0,n=0;for(let i=0;i<N;i++)if(w[i]){gl+=(X[0][i]+X[1][i]+X[2][i])/3;n++;}gl/=n;
  const Y=X.map(()=>new Float32Array(N));let ml=0;
  for(let i=0;i<N;i++){const l=(loc[0][i]+loc[1][i]+loc[2][i])/3+1e-5,d=(l/gl)**(1-keep);
    for(let c=0;c<3;c++)Y[c][i]=X[c][i]/d/((loc[c][i]+1e-5)/l)**cast; if(w[i])ml+=(Y[0][i]+Y[1][i]+Y[2][i])/3;}
  const k=mean**2.2/(ml/n), warm=[1.05,1,.92], out=Buffer.alloc(3*N);
  for(let i=0;i<N;i++){const L=(Y[0][i]+Y[1][i]+Y[2][i])/3*k;
    if(m[i]){const h=Math.floor((i/W|0)/H*9)/8;for(let c=0;c<3;c++)out[3*i+c]=SKY[0][c]*(1-h)+SKY[1][c]*h;continue;}
    for(let c=0;c<3;c++){let v=(L+(Y[c][i]*k-L)*sat)*warm[c];v=Math.max(0,v);v=v*1.25/(1+v*.45);out[3*i+c]=Math.min(255,Math.min(1,v)**(1/2.2)*255);}
    if(fog[i])for(let c=0;c<3;c++)out[3*i+c]=out[3*i+c]*(1-fog[i])+[208,228,232][c]*fog[i];}
  fs.writeFileSync(`${DIR}/${name}-day.rgb`,out);
}
/** What each picture needs: how dark its surroundings are, holes to open, and the town's haze below the rooftops. */
const PLACES={
  alley: {"seeds": [[210, 340], [1132, 300]]},
  forest: {"maxBg": 80},
  foundry: {"auto": 30, "autoY": 290},
  kitchen: {},
  magical_forest: {"maxBg": 31, "tol": 1.6, "mean": 0.5, "keep": 0.5},
  rooftops: {"fogFrom": 330, "auto": 62, "autoY": 230, "boxes": [[338, 110, 480, 272], [866, 110, 990, 272]], "seeds": [[420, 215], [935, 225], [366, 199]], "floodY": 560, "tol": 2.6},
  swamp: {"maxBg": 27, "r": 28, "tol": 1.6, "auto": 33, "autoY": 300},
};
for(const [name,options] of Object.entries(PLACES))day(name,options);
