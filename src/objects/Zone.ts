import * as THREE from 'three';
import gsap from 'gsap';

export interface ZoneDef {
  id: string;
  position: [number,number,number];
  size: [number,number,number];
}

export class Zones {
  scene: THREE.Scene;
  defs: ZoneDef[] = [];
  boxes: { id:string; box: THREE.Box3; mesh: THREE.Mesh }[] = [];
  onEnter?: (id:string)=>void;
  onExit?: (id:string)=>void;
  private currentlyInside: Set<string> = new Set();

  constructor(opts:{ scene: THREE.Scene }) {
    this.scene = opts.scene;
  }

  addZone(id:string, opts:{ position:[number,number,number], size:[number,number,number] }){
    this.defs.push({ id, position:opts.position, size:opts.size });
    const [x,y,z] = opts.position;
    const [sx,sy,sz] = opts.size;
    const geometry = new THREE.BoxGeometry(sx, sy, sz);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent:true, opacity:0.12 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    mesh.name = `zone-${id}`;
    mesh.frustumCulled = false;
    this.scene.add(mesh);

    const min = new THREE.Vector3(x - sx/2, y - sy/2, z - sz/2);
    const max = new THREE.Vector3(x + sx/2, y + sy/2, z + sz/2);
    const box = new THREE.Box3(min, max);

    this.boxes.push({ id, box, mesh });
  }

  update(position: THREE.Vector3){
    for (const z of this.boxes) {
      if (z.box.containsPoint(position)) {
        if (!this.currentlyInside.has(z.id)) {
          this.currentlyInside.add(z.id);
          this.highlight(z.id, true);
          this.onEnter?.(z.id);
        }
      } else {
        if (this.currentlyInside.has(z.id)) {
          this.currentlyInside.delete(z.id);
          this.highlight(z.id, false);
          this.onExit?.(z.id);
        }
      }
    }
  }

  private highlight(id:string, on:boolean){
    const found = this.boxes.find(b => b.id === id);
    if (!found) return;
    gsap.to(found.mesh.material as any, { opacity: on ? 0.24 : 0.08, duration: 0.6, ease:'power2.out' });
    // playful bounce when entering
    if (on) {
      gsap.fromTo(found.mesh.scale, {x:1,y:1,z:1}, { x:1.08,y:1.08,z:1.08, duration:0.35, yoyo:true, repeat:1, ease:'elastic.out(1,0.6)'});
    }
  }
}
