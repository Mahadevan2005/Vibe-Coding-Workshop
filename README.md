# Vibe Coding Workshop — 3D Portfolio

A Bruno Simon–style interactive 3D portfolio using Three.js, cannon-es, GSAP and Vite.

Features
- Drivable low-poly vehicle with physics-like feel (accel, brake, turning, drift)
- Smooth damped follow camera and cinematic transitions with GSAP
- Physical "zones" in the world that trigger UI panels for ABOUT, PROJECTS, SKILLS, CONTACT
- Playful low-poly environment: ramps, blocks, trees, signs
- Polished easing, simple soft shadows, ambient-like shading
- Sound hooks for engine, clicks, ambient
- Modular TypeScript codebase suitable for production iteration

Quickstart
1. Install dependencies:
   npm install

2. Run dev server:
   npm run dev

3. Build for production:
   npm run build

Assets
- Place audio files and optional textures in /public/assets/
  - engine-loop.mp3 (looping)
  - click.wav
  - ambient.mp3

Design Notes
- Physics is performed with cannon-es. The car is a simplified rigid body with force-based controls tuned to feel responsive and toy-like.
- Zones are spatial triggers that pause the physics and fly the camera to a cinematic position. UI panels slide in with GSAP.
- Customize art direction by editing `src/objects/*` and `src/ui/*`.

Enjoy: rock the vibe and iterate!
