/* Same skinning and z-buffer on machines where the browser disables WebGL.
   Rasterize a coarser rig into ImageData. The texture is never tilted as a flat layer. */
(function(root){
'use strict';
const {sin,cos,max,min,abs,ceil,floor}=Math;
function software(mesh,pixels,n,studio=false){
 const {vertices:v,indices:idx}=mesh,N=v.length/10;
 const rgba=new Uint8ClampedArray(n*n*4), bytes=new Uint32Array(rgba.buffer);
 const zbuf=new Float32Array(n*n),out=new Float32Array(N*4),scale=n/1254;
 function render(yaw,pitch,roll,lift,lookX,lookY,blink=0,lx=0,ly=0,wink=0){
  zbuf.fill(-9999);bytes.fill(0);
  const Lx=-.47+.076*lx,Ly=-.51+.043*ly,iz=1/Math.hypot(Lx,Ly,.93);
  let last=-1,cy,sy,cx,sx,cz,sz;
  for(let i=0,j=0;i<v.length;i+=10,j+=4){
   const w=v[i+5];
   if(w!==last){
    cy=cos(yaw*w);sy=sin(yaw*w);cx=cos(pitch*w);sx=sin(pitch*w);cz=cos(roll*w);sz=sin(roll*w);last=w;
   }
   const x=v[i]-636,y=v[i+1]-523,z=v[i+2]-25;
   const u=cy*x+sy*z,b=cy*z-sy*x,h=y*cx+b*sx;
   out[j]=(636+u*cz-h*sz)*scale;
   out[j+1]=(523+u*sz+h*cz+lift*(w>.8?1:.72))*scale;
   out[j+2]=b*cx-y*sx;
   out[j+3]=v[i+6]*(1+.25*sy*v[i+7]+.27*sx*v[i+8]);
   if(studio){
    const X=v[i+7],Y=v[i+8],Z=v[i+9];
    const nx=X*cy+Z*sy,nz=Z*cy-X*sy,ny=Y*cx+nz*sx;
    const diff=Math.max(0,iz*((nx*cz-ny*sz)*Lx+(ny*cz+nx*sz)*Ly+(nz*cx-Y*sx)*.93));
    out[j+3]*=.949+.067*diff;
   }
  }
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j]*4,b=idx[j+1]*4,c=idx[j+2]*4;
   const x0=out[a],y0=out[a+1],x1=out[b],y1=out[b+1],x2=out[c],y2=out[c+1];
   const xB=x1-x0,xC=x2-x0,yB=y1-y0,yC=y2-y0;
   const det=xB*yC-xC*yB;
   if(abs(det)<.000001)continue;
   const L=max(0,ceil(min(x0,x1,x2)-.5)),R=min(n-1,floor(max(x0,x1,x2)-.5)),T=max(0,ceil(min(y0,y1,y2)-.5)),B=min(n-1,floor(max(y0,y1,y2)-.5));
   const A=a*2.5,D=b*2.5,E=c*2.5;
   const db=yC/det,dc=-yB/det;
   for(let y=T;y<=B;y++){
    let s=db*(L+.5-x0)-(y+.5-y0)*xC/det, t=dc*(L+.5-x0)+(y+.5-y0)*xB/det;
    for(let x=L;x<=R;x++,s+=db,t+=dc){
     const r=1-s-t;
     if(r<-.00001||s<-.00001||t<-.00001)continue;
     const p=x+y*n,depth=r*out[a+2]+s*out[b+2]+t*out[c+2];
     if(zbuf[p]>=depth)continue;
     let u=v[A+3]*r+v[D+3]*s+v[E+3]*t,h=v[A+4]*r+v[D+4]*s+v[E+4]*t;
     let f=r*out[a+3]+s*out[b+3]+t*out[c+3];


     if(h>496&&h<561){
      const lid=max(blink,u<624?-wink:wink);
      const along=(u-(u<624?483:765))/(u<624?81:73);
      if(lid>.16&&abs(along)<.98){
        const ht=(u<624?515:512)+lid*(3+33*(1-along*along));
        if(h<ht+3||lid>.895){
         if(abs(h-ht)<3){const k=p*4;zbuf[p]=depth;rgba[k]=36;rgba[k+1]=16;rgba[k+2]=11;rgba[k+3]=255;continue}
         const z=min(1,(h-496)/8,(561-h)/8,(.99-abs(along))*17);
         const p1=(Math.floor(u)+561*1254)*4,p2=(Math.floor(u)+Math.floor(h)*1254)*4;
         const shade=1.016-.038*max(0,min(1,(ht-h)/30));
         const k=p*4;zbuf[p]=depth;
         for(let j=0;j<3;j++)rgba[k+j]=f*((1-z)*pixels[p2+j]+z*shade*pixels[p1+j]);
         rgba[k+3]=255;continue;
        }
      }
      const left=u<624,q=left?(u-426)/131:(u-702)/115;
      if(q>0&&q<1){
       const arc=Math.sqrt(Math.sin(q*Math.PI)),top=left?515+9*q-4.3*arc*arc:524-12*q-4*arc*arc;
       const bottom=(left?516+6*q:522-10*q)+34*arc,l=top+(bottom-top)*max(blink,left?-wink:wink);
       const a=min(h-top,bottom-h);
       if(a>0){
        const k=p*4;
        zbuf[p]=depth;rgba[k+3]=255;
        if(Math.abs(h-l)<2.5){rgba[k]=32;rgba[k+1]=16;rgba[k+2]=12;continue}
        if(h<l){f*=.985-.09*min(1,(l-h)/22);h=561}
        else{
         const R=left?37:35,v=(h-top)/(bottom-top);
         const ii=(u-(left?499:755)-lookX)/R,jj=(h-(left?521:518)-lookY)/R;
         const r2=ii*ii+jj*jj;
         const d1=ii-.176-lx*.062,d2=jj-.089-ly*.106;
         const refl=d1*d1+d2*d2,minor=(d1+.175)**2+(d2-.016)**2;
         f*=.77+.23*min(1,(h-l)/9);
         if(r2>1){f*=.75+.23*Math.sin(v*2.66)+.03*arc;rgba[k]=255*f;rgba[k+1]=240*f;rgba[k+2]=229*f}
         else if(refl<.009||minor<.003){rgba[k]=rgba[k+1]=rgba[k+2]=255}
         else{
          const m=min(1,max(0,(r2-.18)*4.3)),B=min(1,max(0,(jj+.45)/1.38));
          f*=1-.5*min(1,max(0,(r2-.67)*3));
          rgba[k]=f*(20+m*(6+71*B));rgba[k+1]=f*(12+m*(1+31*B));rgba[k+2]=f*(12+8*B*m);
         }continue;
        }
       }
      }
     }
     const q=(min(1253,max(0,u|0))+min(1253,max(0,h|0))*1254)*4;
     if(pixels[q+3]<20)continue;
     zbuf[p]=depth;
     const k=p*4;
     rgba[k]=pixels[q]*f;rgba[k+1]=pixels[q+1]*f;rgba[k+2]=pixels[q+2]*f;rgba[k+3]=pixels[q+3];
    }
   }
  }
  return rgba;
 }
 return render;
}
root.studioCPU=software;
})(typeof window==='undefined'?module.exports:window);
