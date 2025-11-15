import * as THREE from 'three';
import gsap from 'gsap';

export class UI {
  root: HTMLElement;
  panels: Record<string, HTMLElement> = {};
  camera: THREE.PerspectiveCamera;

  constructor(opts:{ root: HTMLElement, camera: THREE.PerspectiveCamera }){
    this.root = opts.root;
    this.camera = opts.camera;
  }

  init(){
    // collect panels by data-zone attribute
    const panels = this.root.querySelectorAll<HTMLElement>('.panel');
    panels.forEach(p => {
      const id = p.dataset.zone;
      if (id) this.panels[id] = p;
    });

    // set initial hidden state
    Object.values(this.panels).forEach(p => {
      p.style.pointerEvents = 'auto';
      p.setAttribute('aria-hidden', 'true');
      p.style.transform = 'translateY(20px)';
      p.style.opacity = '0';
    });
  }

  showPanel(id:string){
    const panel = this.panels[id];
    if (!panel) return;
    panel.setAttribute('aria-hidden', 'false');
    gsap.killTweensOf(panel);
    gsap.to(panel, { x: 0, y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', overwrite: true });
    // camera cinematic: move camera toward zone
    // compute a cinematic offset based on the zone mesh if available
    const target = this.findZonePosition(id);
    if (target) {
      const camTo = target.clone().add(new THREE.Vector3(0, 4.5, 10));
      gsap.to(this.camera.position, { x: camTo.x, y: camTo.y, z: camTo.z, duration: 1.25, ease: 'power2.inOut' });
    }
  }

  hidePanel(id:string){
    const panel = this.panels[id];
    if (!panel) return;
    panel.setAttribute('aria-hidden', 'true');
    gsap.to(panel, { y: 20, opacity: 0, duration: 0.6, ease: 'power2.in' });
    // optional: return camera to default follow will be handled by app's follow logic
  }

  private findZonePosition(id:string): THREE.Vector3 | null {
    const el = this.root.querySelector<HTMLElement>(`.panel[data-zone="${id}"]`);
    if (!el) return null;
    // we don't have direct mapping to 3D zones here; this is a simple placeholder
    // prefer querying global window.zones if you bind it. For now pick a heuristic:
    switch(id){
      case 'about': return new THREE.Vector3(-15,1.5,-8);
      case 'projects': return new THREE.Vector3(10,1.5,-8);
      case 'skills': return new THREE.Vector3(-3,1.5,-20);
      case 'contact': return new THREE.Vector3(0,1.5,30);
    }
    return null;
  }
}
