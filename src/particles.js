// One pool of points for weather, smoke and sparkles.
import * as THREE from 'three';

const AIR = 110, BURST = 220, MAX = AIR + BURST;
// kind: 0 soft puff, 1 rain streak, 2 sparkle, 3 petal
const LOOK = {
  petal: { kind: 3, color: '#ffc4dc', size: 0.26, fall: 1.1, sway: 1.2, alpha: 0.95 },
  snow: { kind: 0, color: '#ffffff', size: 0.22, fall: 1.5, sway: 0.8, alpha: 0.9 },
  spark: { kind: 0, color: '#ffd9f0', size: 0.13, fall: -0.25, sway: 0.5, alpha: 0.7 },
  firefly: { kind: 0, color: '#d8ff8a', size: 0.17, fall: -0.15, sway: 1.6, alpha: 0.95 },
  bubble: { kind: 0, color: '#c8f6ff', size: 0.2, fall: -0.7, sway: 0.7, alpha: 0.5 },
  rain: { kind: 1, color: '#bcd0ff', size: 1.1, fall: 24, sway: 0, alpha: 0.5 },
};

export class Particles {
  constructor(scene) {
    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAX * 3); this.col = new Float32Array(MAX * 4); this.info = new Float32Array(MAX * 2);
    this.vel = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.span = new Float32Array(MAX); this.size = new Float32Array(MAX);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('info', new THREE.BufferAttribute(this.info, 2));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, uniforms: { uScale: { value: 600 } },
      vertexShader: `attribute vec4 tint; attribute vec2 info; varying vec4 vTint; varying float vKind; uniform float uScale;
        void main(){ vTint=tint; vKind=info.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(180., info.x*uScale/max(.5,-p.z)); }`,
      fragmentShader: `varying vec4 vTint; varying float vKind;
        void main(){ vec2 p=gl_PointCoord*2.-1.; float a;
          if(vKind<.5) a=1.-smoothstep(0.,1.,length(p));
          else if(vKind<1.5) a=(1.-smoothstep(0.,.07,abs(p.x)))*(1.-smoothstep(.3,1.,abs(p.y)));
          else if(vKind<2.5) a=clamp(.09/(abs(p.x)*abs(p.y)*9.+.05)-.25,0.,1.)*(1.-smoothstep(.2,1.,length(p)));
          else { vec2 q=mat2(.8,.6,-.6,.8)*p; a=1.-smoothstep(.85,1.,length(q*vec2(1.1,1.9))); }
          if(a*vTint.a<.01) discard; gl_FragColor=vec4(vTint.rgb,a*vTint.a); #include <colorspace_fragment> }`.replace('#include', '\n#include').replace('fragment> }', 'fragment>\n}'),
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points);
    this.next = 0; this.c = new THREE.Color(); this.setAir('spark');
  }

  setAir(name) {
    this.air = LOOK[name]; this.c.set(this.air.color);
    for (let i = 0; i < AIR; i++) {
      this.pos.set([(Math.random() - 0.5) * 26, Math.random() * 12, -Math.random() * 40 + 6], i * 3);
      this.col.set([this.c.r, this.c.g, this.c.b, this.air.alpha], i * 4);
      this.info.set([this.air.size, this.air.kind], i * 2); this.span[i] = Math.random() * 6;
    }
  }

  emit(x, y, z, { color = '#fff', size = 0.5, kind = 0, spread = 2, up = 2, back = 0, life = 0.6, count = 1, alpha = 0.9 }) {
    this.c.set(color);
    for (let n = 0; n < count; n++) {
      const i = AIR + this.next; this.next = (this.next + 1) % BURST;
      this.pos.set([x, y, z], i * 3);
      this.vel.set([(Math.random() - 0.5) * 2 * spread, up * (0.4 + Math.random() * 0.8), back + (Math.random() - 0.5) * 2 * spread], i * 3);
      this.col.set([this.c.r, this.c.g, this.c.b, alpha], i * 4);
      this.info.set([size, kind], i * 2); this.size[i] = alpha; this.life[i] = this.span[i] = life * (0.7 + Math.random() * 0.6);
    }
  }

  /** Weather stays in a box around x, y, z, so there is always some in view. */
  update(dt, t, x, y, z) {
    const { pos, vel, col, info, life, span, air } = this, near = (v, c, half) => (v > c + half || v < c - half ? c - half + (((v - c + half) % (half * 2)) + half * 2) % (half * 2) : v);
    for (let i = 0; i < AIR; i++) {
      const k = i * 3;
      pos[k] = near(pos[k] + Math.sin(t * 1.3 + span[i] * 5) * air.sway * dt, x, 17); pos[k + 1] = near(pos[k + 1] - air.fall * dt, y + 6, 6); pos[k + 2] = near(pos[k + 2], z, 17);
    }
    for (let i = AIR; i < MAX; i++) {
      if (life[i] <= 0) { col[i * 4 + 3] = 0; continue; }
      life[i] -= dt;
      const k = i * 3;
      vel[k + 1] -= 2.5 * dt;
      pos[k] += vel[k] * dt; pos[k + 1] = pos[k + 1] + vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      col[i * 4 + 3] = this.size[i] * Math.max(0, life[i] / span[i]);
      if (info[i * 2 + 1] === 0) info[i * 2] += dt * 1.2;
    }
    for (const a of ['position', 'tint', 'info']) this.geo.attributes[a].needsUpdate = true;
  }
}
