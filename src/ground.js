// 腳下的接觸陰影：躲在車底、桌下、水管裡照不到光，靠它讓腳踏實踩在地上
import * as THREE from 'three';

let G; const geo = () => (G ||= new THREE.PlaneGeometry(2, 2, 10, 10).rotateX(-Math.PI / 2)), SOFT = 0.1;
const VS = `uniform vec4 uC;uniform vec3 uR;varying vec2 vP;
void main(){vP=position.xz*(uC.zw+${SOFT.toFixed(2)});vec3 p=vec3(uC.x+vP.x,0.,uC.y+vP.y);if(uR.x>0.){float u=p.x*uR.y+p.z*uR.z;p.y+=uR.x-sqrt(max(0.,uR.x*uR.x-u*u));}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FS = `uniform vec4 uC;uniform float uA;varying vec2 vP;
void main(){float d=(length(vP/uC.zw)-1.)*min(uC.z,uC.w);gl_FragColor=vec4(.014,.010,.012,uA*(1.-smoothstep(-.05,${SOFT.toFixed(2)},d)));
#include <colorspace_fragment>
}`;
export class Ground {
  constructor(parent) {
    const u = this.u = { uC: { value: new THREE.Vector4(0, 0, 0.1, 0.1) }, uR: { value: new THREE.Vector3() }, uA: { value: 0 } }, m = this.mesh = new THREE.Mesh(geo(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: u, vertexShader: VS, fragmentShader: FS }));
    m.frustumCulled = false; m.renderOrder = 1.5; m.position.y = 0.008; parent.add(m);
  }
  // 腳印的範圍、濃度；bend = [水管半徑, 水管方向與身體的夾角]
  set(x0, x1, z0, z1, a, bend) { const u = this.u; this.mesh.visible = a > 0.02; u.uC.value.set((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2); u.uA.value = a; if (bend) u.uR.value.set(bend[0], Math.cos(bend[1]), -Math.sin(bend[1])); else u.uR.value.x = 0; }
  dispose() { this.mesh.material.dispose(); }
}
