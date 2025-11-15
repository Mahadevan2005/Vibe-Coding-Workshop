import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { PhysicsEngine } from '../engine/Physics';
import gsap from 'gsap';

export interface VehicleOptions {
  scene: THREE.Scene;
  physics: PhysicsEngine;
  initial?: { x:number, y:number, z:number };
}

export class Vehicle {
  scene: THREE.Scene;
  physics: PhysicsEngine;
  body!: CANNON.Body;
  mesh!: THREE.Object3D;
  freezePhysics = false;

  // controls
  private keys = { forward:false, back:false, left:false, right:false, handbrake:false };
  private enginePower = 150;
  private brakingForce = 6;
  private steerAngle = 0;
  private maxSteer = 0.6;
  private driftFactor = 0.95;

  constructor(opts: VehicleOptions) {
    this.scene = opts.scene;
    this.physics = opts.physics;
    this.pos = opts.initial ?? { x:0,y:2,z:8 };
    this.build();
    this.addListeners();
  }

  pos:{x:number,y:number,z:number};

  init(){
    // add to scene & physics
    this.scene.add(this.mesh);
    this.physics.addBody(this.body);
  }

  build(){
    // Three mesh (low-poly toy car)
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1.6, 0.6, 3);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b, flatShading:true });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.35;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // roof
    const roofGeo = new THREE.BoxGeometry(1.2, 0.3, 1.2);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness:0.2, roughness:0.6 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 0.6, -0.1);
    roof.castShadow = true;
    group.add(roof);

    // wheels (stylized spheres)
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.5, 8);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, flatShading:true });
    const makeWheel = (x:number, z:number) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(x, 0.15, z);
      w.castShadow = true;
      return w;
    };
    group.add(makeWheel(0.9, 1.1));
    group.add(makeWheel(-0.9, 1.1));
    group.add(makeWheel(0.9, -1.1));
    group.add(makeWheel(-0.9, -1.1));

    // playful details
    const eyeGeo = new THREE.SphereGeometry(0.08, 8, 6);
    const eyeMat = new THREE.MeshStandardMaterial({ color:0x111111 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.35, 0.67, 1.35);
    group.add(leftEye);
    const rightEye = leftEye.clone();
    rightEye.position.set(0.35, 0.67, 1.35);
    group.add(rightEye);

    group.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.mesh = group;

    // Cannon body - simplified box
    const chassisShape = new CANNON.Box(new CANNON.Vec3(0.8, 0.3, 1.5));
    const body = new CANNON.Body({
      mass: 200,
      position: new CANNON.Vec3(this.pos.x, this.pos.y, this.pos.z),
      shape: chassisShape,
      linearDamping: 0.15,
      angularDamping: 0.4
    });
    this.body = body;
  }

  update(dt:number){
    // Sync mesh to physics body
    if (!this.freezePhysics){
      this.mesh.position.copy(this.body.position as any);
      this.mesh.quaternion.copy(this.body.quaternion as any);

      // Controls -> forces
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.mesh.quaternion);
      const vel = new THREE.Vector3(this.body.velocity.x, this.body.velocity.y, this.body.velocity.z);
      const forwardSpeed = vel.dot(forward);

      // Driving
      if (this.keys.forward) {
        const force = forward.clone().multiplyScalar(this.enginePower);
        this.body.applyForce(new CANNON.Vec3(force.x, force.y, force.z), this.body.position);
      }
      if (this.keys.back) {
        const force = forward.clone().multiplyScalar(-this.enginePower * 0.6);
        this.body.applyForce(new CANNON.Vec3(force.x, force.y, force.z), this.body.position);
      }

      // Steering: apply torque to simulate steering turn
      const steer = (this.keys.left ? 1 : 0) + (this.keys.right ? -1 : 0);
      if (Math.abs(steer) > 0) {
        const turningTorque = 30 * steer;
        this.body.angularVelocity.vadd(new CANNON.Vec3(0, turningTorque * dt, 0), this.body.angularVelocity);
      }

      // Drift / lateral damping: remove lateral velocity
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.mesh.quaternion);
      const lateralVel = right.multiplyScalar(vel.dot(right));
      // dampen lateral component by factor so it can drift if fast
      const lateralDamp = this.driftFactor;
      const correctedVel = vel.clone().sub(lateralVel.multiplyScalar(1 - lateralDamp));
      this.body.velocity.set(correctedVel.x, correctedVel.y, correctedVel.z);

      // handbrake
      if (this.keys.handbrake) {
        this.body.velocity.scale(0.97, this.body.velocity);
        this.body.angularVelocity.scale(0.95, this.body.angularVelocity);
      }
    } else {
      // when frozen, gently keep vehicle visually stable
      gsap.to(this.mesh.position, { x: this.body.position.x, y: this.body.position.y, z: this.body.position.z, duration: 0.6, ease: 'power2.out' });
      gsap.to(this.mesh.rotation, { x: this.body.quaternion.x, y: this.body.quaternion.y, z: this.body.quaternion.z, duration: 0.6, ease: 'power2.out' });
    }
  }

  getPosition(){
    return new THREE.Vector3(this.body.position.x, this.body.position.y, this.body.position.z);
  }

  getThreeObject(){
    return this.mesh;
  }

  reset(){
    this.body.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.body.velocity.set(0,0,0);
    this.body.angularVelocity.set(0,0,0);
    this.body.quaternion.set(0,0,0,1);
    this.mesh.position.set(this.pos.x, this.pos.y, this.pos.z);
  }

  // Input handling
  private addListeners(){
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
  }

  private onKey(e:KeyboardEvent, down:boolean){
    const k = e.key.toLowerCase();
    if (k === 'w' || e.code === 'ArrowUp') this.keys.forward = down;
    if (k === 's' || e.code === 'ArrowDown') this.keys.back = down;
    if (k === 'a' || e.code === 'ArrowLeft') this.keys.left = down;
    if (k === 'd' || e.code === 'ArrowRight') this.keys.right = down;
    if (e.code === 'Space') this.keys.handbrake = down;

    // Prevent page from scrolling on space
    if (down && e.code === 'Space') e.preventDefault();
  }
}
