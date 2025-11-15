import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { PhysicsEngine } from '../engine/Physics';

export interface TerrainOptions {
  scene: THREE.Scene;
  physics: PhysicsEngine;
}

export class Terrain {
  scene: THREE.Scene;
  physics: PhysicsEngine;

  constructor(opts: TerrainOptions) {
    this.scene = opts.scene;
    this.physics = opts.physics;
  }

  async init() {
    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(160, 160, 10, 10);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x0b1830, side: THREE.DoubleSide, flatShading:true });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.position.y = 0;
    this.scene.add(ground);

    // Simple bumps / tiles for playful look
    for (let i = 0; i < 12; i++) {
      const size = 1 + Math.random() * 3;
      const boxGeo = new THREE.BoxGeometry(size, size * 0.25, size);
      const boxMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random()*0.1+0.55, 0.6, 0.15), flatShading:true });
      const box = new THREE.Mesh(boxGeo, boxMat);
      box.position.set((Math.random()-0.5)*40, size*0.125, (Math.random()-0.5)*40);
      box.castShadow = true;
      this.scene.add(box);

      // physics static boxes
      const halfExtents = new CANNON.Vec3(size/2, (size*0.25)/2, size/2);
      const boxShape = new CANNON.Box(halfExtents);
      const body = new CANNON.Body({ mass: 0 });
      body.addShape(boxShape);
      body.position.set(box.position.x, box.position.y, box.position.z);
      this.physics.addBody(body);
    }

    // simple ramps
    for (let i=0; i<3; i++){
      const rampGeo = new THREE.BoxGeometry(6, 0.6, 8);
      const rampMat = new THREE.MeshStandardMaterial({ color: 0x88c0ff, flatShading:true });
      const ramp = new THREE.Mesh(rampGeo, rampMat);
      ramp.position.set(-20 + i * 12, 0.3, -6 - i * 8);
      ramp.rotation.x = -0.18;
      ramp.receiveShadow = true;
      ramp.castShadow = true;
      this.scene.add(ramp);

      const rampShape = new CANNON.Box(new CANNON.Vec3(3, 0.3, 4));
      const body = new CANNON.Body({ mass:0 });
      body.addShape(rampShape);
      body.position.copy(ramp.position as any);
      body.quaternion.copy(ramp.quaternion as any);
      this.physics.addBody(body);
    }

    // toys: low-poly trees and signs
    for (let i = 0; i < 12; i++) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,1.2,6), new THREE.MeshStandardMaterial({ color:0x8b5a2b }));
      const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 6), new THREE.MeshStandardMaterial({ color:0x4ade80 }));
      trunk.position.set((Math.random()-0.5)*60, 0.6, (Math.random()-0.5)*60);
      foliage.position.set(trunk.position.x, 1.4, trunk.position.z);
      trunk.castShadow = true;
      foliage.castShadow = true;
      this.scene.add(trunk, foliage);
    }

    // subtle ambient particles / floating shapes
    const particles = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: 0xfff1c1, opacity:0.08, transparent:true });
    for (let i=0;i<40;i++){
      const s = 0.25 + Math.random()*0.8;
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), pMat);
      p.position.set((Math.random()-0.5)*60, 1 + Math.random()*8, (Math.random()-0.5)*60);
      p.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
      particles.add(p);
    }
    this.scene.add(particles);
  }
}
