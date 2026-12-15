window.initSigil=()=>{let run=true,red=false,dirty=true;window.updateSigil=(v,m)=>{red=v;run=m;dirty=true};const T=THREE,a=document.querySelector('article'),r=new T.WebGLRenderer({alpha:true,antialias:true}),scene=new T.Scene,c=new T.PerspectiveCamera(36,1,.1,100),g=new T.Group
a.append(r.domElement);scene.add(g);r.setPixelRatio(Math.min(devicePixelRatio,1.4))
function size(){if(!a.clientWidth||!a.clientHeight)return;c.aspect=a.clientWidth/a.clientHeight;c.position.z=Math.max(9,8.5/c.aspect);c.updateProjectionMatrix();r.setSize(a.clientWidth,a.clientHeight)}
size()
const mat=new T.ShaderMaterial({uniforms:{tint:{value:new T.Vector3()}},vertexShader:`varying vec3 N,P;void main(){N=normalMatrix*normal;P=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(P,1.);}`,fragmentShader:`varying vec3 N,P;uniform vec3 tint;void main(){vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);float h=r.y+.22*sin(5.*r.x+2.*r.z)+.1*r.z;float l=.045+.67*smoothstep(.22,.75,h)+.85*exp(-abs(h-.12)*32.)+.8*exp(-abs(h+.59)*15.)+.55*pow(abs(r.x),12.);vec3 col=vec3(.88,.93,1.)*l+tint*pow(max(0.,-r.z),4.)*.83+vec3(.85)*pow(1.-abs(dot(n,v)),4.);gl_FragColor=vec4(col,1.);}`})
function spike(points,w){
let curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),geo=new T.TubeGeometry(curve,100,1,32,false),pos=geo.attributes.position
for(let j=0;j<=100;j++){let t=j/100,p=curve.getPointAt(t)
for(let k=0;k<=32;k++){let idx=j*33+k,q=new T.Vector3().fromBufferAttribute(pos,idx).sub(p),angle=k*Math.PI/16
q.multiplyScalar(w*Math.pow(Math.sin(Math.PI*t),1.32)*(.88+.15*Math.sin(3*angle+9*t)+.06*Math.cos(5*angle-12*t))).add(p);pos.setXYZ(idx,q.x,q.y,q.z)}}
geo.computeVertexNormals();g.add(new T.Mesh(geo,mat))}
for(let s of [-1,1]){
spike([[0,-2.36,0],[s*.34,-.65,.12],[s*.83,.52,0],[s*2.15,1.93,-.35]],.39)
spike([[0,-1.7,0],[s*.63,-.23,-.15],[s*1.52,.46,.23],[s*1.65,1.32,0]],.155)
spike([[s*.04,-1.34,.1],[s*.14,.38,.28],[s*.77,1.11,0],[s*.91,1.96,-.24]],.17)
spike([[s*.18,-.78,.23],[s*.85,.04,.32],[s*1.4,.02,.1],[s*2.33,.75,0]],.095)
spike([[s*.49,.3,.1],[s*.93,-.27,.1],[s*1.2,-1.05,-.2]],.084)
spike([[s*.12,-1.83,0],[s*.53,-.95,0],[s*1.51,-.49,-.12]],.066)}
spike([[0,-1.15,.22],[0,.28,.45],[0,1.53,.1]],.145)
let x=0,y=0,spin=0,t=0,last=0
a.onpointermove=e=>{dirty=true;x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5;if(e.buttons)spin+=e.movementX*.01}
a.onpointerdown=e=>a.setPointerCapture(e.pointerId)
const render=ms=>{if(ms-last<30&&!dirty)return;if(run)t+=Math.min(50,ms-last)*.001;last=ms;g.rotation.y+=(spin+x*.85+.45*Math.sin(t*.72)-g.rotation.y)*.08;g.rotation.x+=(y*.55+.08*Math.cos(t)-g.rotation.x)*.08;g.position.y=.12+.055*Math.sin(t*1.4);mat.uniforms.tint.value.set(...(red?[.95,.08,.14]:[.46,.21,1]));if(run||Math.abs(spin+x*.85+.45*Math.sin(t*.72)-g.rotation.y)>.001||dirty){r.render(scene,c);dirty=false}}
let visible=false
function refresh(){
 const show=!!a.clientWidth&&!document.hidden
 if(show){size();dirty=true}
 if(show!==visible){visible=show;r.setAnimationLoop(show?render:null)}
}
new ResizeObserver(refresh).observe(a)
document.addEventListener('visibilitychange',refresh)
refresh()
}