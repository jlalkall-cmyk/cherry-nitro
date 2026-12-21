// The camera's look: neon reflections for the paintwork, and the glow around every light. Turns itself down on slower phones.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/** A dark studio with coloured light strips: this is what the clearcoat and chrome reflect. */
export function neonStudio(renderer) {
  const s = new THREE.Scene(), strip = (w, h, x, y, z, r, g, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(r, g, b); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.MeshBasicMaterial({ color: '#33224f', side: THREE.BackSide })));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 24).rotateX(-Math.PI / 2).translate(0, -5, 0), new THREE.MeshBasicMaterial({ color: '#150d26' })); s.add(floor);
  strip(16, 2, 0, 13, -3, 7, 6.5, 7.5); strip(16, 1.2, 0, 12, 6, 6, 5.5, 6.5);
  strip(22, 1.6, -14, 5, 0, 9, 1.2, 5); strip(22, 1.6, 14, 5, 0, 1, 5, 9);
  strip(9, 1.4, 0, 5, 16, 6, 1.6, 5.5); strip(9, 1.4, 0, 6, -16, 4, 3, 9);
  const gen = new THREE.PMREMGenerator(renderer), t = gen.fromScene(s, 0.015).texture;
  gen.dispose(); return t;
}

export class Lens {
  constructor(renderer, scene, camera) {
    Object.assign(this, { renderer, scene, camera, level: 0, auto: true, sum: 0, n: 0 });
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(renderer, target);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.6, 0.55, 0.97);
    this.composer.addPass(new RenderPass(scene, camera)); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
  }
  size() {
    const w = innerWidth, h = innerHeight, ratio = Math.min([2, 1.5, 1.5, 1][this.level], devicePixelRatio || 1);
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(ratio); this.composer.setSize(w, h);
  }
  draw() { if (this.level < 2) this.composer.render(); else this.renderer.render(this.scene, this.camera); }
  /** Watch the frame rate while driving and drop one step at a time if it cannot keep up. */
  watch(ms) {
    if (!this.auto || ms > 200) return false;
    this.sum += ms; if (++this.n < 100) return false;
    const mean = this.sum / this.n; this.sum = this.n = 0;
    if (mean > (this.level < 2 ? 21 : 40) && this.level < 3) { this.level++; this.size(); return true; }
    return false;
  }
}
