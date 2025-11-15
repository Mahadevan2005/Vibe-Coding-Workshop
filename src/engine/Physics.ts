import * as CANNON from 'cannon-es';
import * as THREE from 'three';

export interface PhysicsOpts {
  gravity?: [number, number, number];
}

export class PhysicsEngine {
  world!: CANNON.World;
  material!: CANNON.Material;
  contactMaterial!: CANNON.ContactMaterial;

  constructor(private opts: PhysicsOpts = {}) {}

  init() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(...(this.opts.gravity ?? [0, -9.82, 0]))
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    this.material = new CANNON.Material('default');
    this.contactMaterial = new CANNON.ContactMaterial(this.material, this.material, {
      friction: 0.3,
      restitution: 0.0
    });
    this.world.defaultContactMaterial = this.contactMaterial;
  }

  addBody(body: CANNON.Body) {
    this.world.addBody(body);
  }

  step(dt:number, paused=false){
    if (paused) return;
    // fixed time stepping with max substeps
    this.world.step(1/60, dt, 3);
  }
}
