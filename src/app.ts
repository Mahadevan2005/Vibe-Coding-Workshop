import * as THREE from 'three';
import { Renderer } from './engine/Renderer';
import { PhysicsEngine } from './engine/Physics';
import { Vehicle } from './objects/Vehicle';
import { Terrain } from './objects/Terrain';
import { Zones } from './objects/Zone';
import { UI } from './ui/UI';

export interface AppOptions {
  canvasId: string;
  uiRoot: HTMLElement;
}

export class App {
  canvas: HTMLCanvasElement;
  renderer!: Renderer;
  physics!: PhysicsEngine;
  scene!: THREE.Scene;
  camera!: THREE.PerspectiveCamera;
  vehicle!: Vehicle;
  terrain!: Terrain;
  zones!: Zones;
  ui!: UI;
  private lastTime = 0;
  private running = false;

  constructor(private opts: AppOptions) {
    const el = document.getElementById(opts.canvasId);
    if (!el || !(el instanceof HTMLCanvasElement)) throw new Error('Canvas not found');
    this.canvas = el;
  }

  async init() {
    // Scene + Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x071026, 0.02);

    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1000);
    this.camera.position.set(0, 6, -12);

    // Renderer
    this.renderer = new Renderer({ canvas: this.canvas, scene: this.scene, camera: this.camera });
    this.renderer.init();

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x223344, 0.5);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffe8c6, 1.2);
    dir.position.set(8, 18, 8);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 0.5;
    dir.shadow.camera.far = 200;
    this.scene.add(dir);

    // Physics
    this.physics = new PhysicsEngine({ gravity: [0, -9.82, 0] });
    this.physics.init();

    // World objects
    this.terrain = new Terrain({ scene: this.scene, physics: this.physics });
    await this.terrain.init();

    this.vehicle = new Vehicle({
      scene: this.scene,
      physics: this.physics,
      initial: { x: 0, y: 2, z: 8 }
    });
    this.vehicle.init();

    this.zones = new Zones({ scene: this.scene });
    this.zones.addZone('about', { position: [ -15, 2, -8 ], size:[6,4,6] });
    this.zones.addZone('projects', { position: [ 10, 1, -8 ], size:[8,4,8] });
    this.zones.addZone('skills', { position: [ -3, 1, -20 ], size:[10,4,6] });
    this.zones.addZone('contact', { position: [ 0, 1, 30 ], size:[8,4,8] });

    // UI
    this.ui = new UI({ root: this.opts.uiRoot, camera: this.camera });
    this.ui.init();

    // Wire up zone callbacks
    this.zones.onEnter = (zoneId:string) => {
      this.onZoneEnter(zoneId);
    };
    this.zones.onExit = (zoneId:string) => {
      this.onZoneExit(zoneId);
    };

    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'r') {
        this.vehicle.reset();
        this.showToast('Vehicle reset');
      }
    });
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  }

  stop() { this.running = false; }

  private loop(t: number) {
    if (!this.running) return;
    const dt = Math.min(0.05, (t - this.lastTime) / 1000);
    this.lastTime = t;

    // update controls and physics
    this.vehicle.update(dt);
    this.physics.step(dt, this.vehicle.freezePhysics);

    // zones detection (position-based)
    this.zones.update(this.vehicle.getPosition());

    // camera follow
    this.updateCamera(dt);

    // renderer
    this.renderer.render();

    requestAnimationFrame(this.loop.bind(this));
  }

  private updateCamera(dt:number){
    // Smooth follow: camera target sits slightly behind the vehicle
    const carPos = this.vehicle.getThreeObject().position.clone();
    const carDir = new THREE.Vector3(0, 0, 1).applyQuaternion(this.vehicle.getThreeObject().quaternion);
    const desired = carPos.clone().addScaledVector(carDir, -8);
    desired.y += 4;

    // smooth lerp
    const lerp = Math.min(1, dt * 5);
    this.camera.position.lerp(desired, lerp);

    // look at the vehicle with smooth rotation
    const lookAt = carPos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const current = new THREE.Vector3();
    this.camera.getWorldDirection(current);
    this.camera.lookAt(lookAt);
  }

  private onZoneEnter(zoneId:string){
    // Pause vehicle physics for cinematic camera transition & show UI
    this.vehicle.freezePhysics = true;
    this.ui.showPanel(zoneId);
  }

  private onZoneExit(zoneId:string){
    this.ui.hidePanel(zoneId);
    this.vehicle.freezePhysics = false;
  }

  private onResize(){
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.onResize();
  }

  private showToast(message:string, time=2000){
    const toast = document.getElementById('toast')!;
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(()=>toast.classList.add('hidden'), time);
  }
}
