import * as THREE from 'three';

export interface RendererOpts {
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

export class Renderer {
  private renderer!: THREE.WebGLRenderer;
  private canvas: HTMLCanvasElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  constructor(opts: RendererOpts) {
    this.canvas = opts.canvas;
    this.scene = opts.scene;
    this.camera = opts.camera;
  }

  init() {
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // post-processing hint: for now keep single pass for simplicity
    this.renderer = renderer;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  onResize(){
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
