import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Stylized low-poly 3D cricket stadium driven strictly by Framer Motion's
 * smoothProgress (0 -> 1). Properly disposes all Three.js resources on unmount.
 */
export default function IntroThreeScene({ progressMotionValue, onWebGLError }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onWebGLError?.();
      return undefined;
    }

    const disposables = { geometries: [], materials: [] };
    const trackGeo = (g) => {
      disposables.geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      disposables.materials.push(m);
      return m;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07142B');
    scene.fog = new THREE.Fog('#07142B', 22, 54);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(4.8, 3.8, 16.4);
    camera.lookAt(0, 1.1, 2.0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight('#B8D4FF', 0.75);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight('#FFFFFF', 1.35);
    dirLight.position.set(8, 16, 10);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 0.55);
    rimLight.position.set(-10, 8, -12);
    scene.add(rimLight);

    // Outfield & Boundary Ring
    const outfield = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(28, 48)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.9 }))
    );
    outfield.rotation.x = -Math.PI / 2;
    scene.add(outfield);

    const boundary = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(21.5, 22.0, 64)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: '#F8FAFC',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
        })
      )
    );
    boundary.rotation.x = -Math.PI / 2;
    boundary.position.y = 0.015;
    scene.add(boundary);

    // Pitch Strip & Crease Lines
    const pitch = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, 0.06, 20)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#D6B483', roughness: 0.85 }))
    );
    pitch.position.y = 0.02;
    scene.add(pitch);

    const creaseMat = trackMat(new THREE.MeshBasicMaterial({ color: '#F8FAFC' }));
    const creaseGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.02, 0.07));
    for (const zPos of [-7.4, 7.4]) {
      const crease = new THREE.Mesh(creaseGeo, creaseMat);
      crease.position.set(0, 0.055, zPos);
      scene.add(crease);
    }

    // Helper: Stumps + Bails
    const stumpMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 }));
    const stumpGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 10));
    const bailGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8));

    function createStumps(zPos) {
      const group = new THREE.Group();
      for (const xOff of [-0.14, 0, 0.14]) {
        const stump = new THREE.Mesh(stumpGeo, stumpMat);
        stump.position.set(xOff, 0.42, 0);
        group.add(stump);
      }
      for (const xOff of [-0.07, 0.07]) {
        const bail = new THREE.Mesh(bailGeo, stumpMat);
        bail.rotation.z = Math.PI / 2;
        bail.position.set(xOff, 0.82, 0);
        group.add(bail);
      }
      group.position.set(0, 0, zPos);
      scene.add(group);
    }
    createStumps(-8.2);
    createStumps(8.2);

    // 4 Minimalist Floodlight Towers
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.6 }));
    const headMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#E0F2FE' })
    );
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 13, 8));
    const headGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.9, 0.35));

    const towerCoords = [
      [-14, -14],
      [14, -14],
      [-15, 13],
      [15, 13],
    ];
    for (const [tx, tz] of towerCoords) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(tx, 6.5, tz);
      scene.add(pole);

      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(tx, 13.0, tz);
      head.lookAt(0, 0, 0);
      scene.add(head);

      const glow = new THREE.PointLight('#BAE6FD', 18, 35, 1.8);
      glow.position.set(tx * 0.9, 12.2, tz * 0.9);
      scene.add(glow);
    }

    // Stylized Geometric Bowler (z = -9.0)
    const jerseyBlue = trackMat(new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.45 }));
    const jerseyGold = trackMat(new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.45 }));
    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E2B48C', roughness: 0.6 }));
    const padMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.5 }));
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D9A05B', roughness: 0.55 }));

    const bowlerGroup = new THREE.Group();
    const bowlerBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.26, 0.68, 6, 12)), jerseyGold);
    bowlerBody.position.y = 1.05;
    bowlerGroup.add(bowlerBody);

    const bowlerHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 12, 12)), skinMat);
    bowlerHead.position.y = 1.72;
    bowlerGroup.add(bowlerHead);

    const bowlerArmPivot = new THREE.Group();
    bowlerArmPivot.position.set(0.32, 1.38, 0);
    const bowlerArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.06, 0.68, 8)), jerseyGold);
    bowlerArm.position.y = -0.28;
    bowlerArmPivot.add(bowlerArm);
    bowlerGroup.add(bowlerArmPivot);

    bowlerGroup.position.set(0.35, 0, -9.0);
    scene.add(bowlerGroup);

    // Stylized Geometric Batter (z = +7.5) + Bat
    const batterGroup = new THREE.Group();
    const batterBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 0.72, 6, 12)), jerseyBlue);
    batterBody.position.y = 1.08;
    batterGroup.add(batterBody);

    const batterHelmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 14, 14)), jerseyBlue);
    batterHelmet.position.y = 1.76;
    batterGroup.add(batterHelmet);

    for (const px of [-0.12, 0.12]) {
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.62, 0.18)), padMat);
      pad.position.set(px, 0.34, 0.06);
      batterGroup.add(pad);
    }

    const batPivot = new THREE.Group();
    batPivot.position.set(-0.28, 1.25, -0.1);
    const batHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8)), poleMat);
    batHandle.position.y = -0.14;
    batPivot.add(batHandle);

    const batBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.72, 0.06)), woodMat);
    batBlade.position.y = -0.62;
    batPivot.add(batBlade);

    batterGroup.add(batPivot);
    batterGroup.position.set(-0.35, 0, 7.45);
    batterGroup.rotation.y = Math.PI * 0.15;
    scene.add(batterGroup);

    // Glossy Crimson Cricket Ball + White Stitched Torus Seam
    const ballGroup = new THREE.Group();
    const ballSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.22, 24, 24)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#9E1B28', roughness: 0.22, metalness: 0.18 }))
    );
    ballGroup.add(ballSphere);

    const seam = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.222, 0.016, 8, 32)),
      trackMat(new THREE.MeshBasicMaterial({ color: '#F8FAFC' }))
    );
    seam.rotation.y = Math.PI / 4;
    ballGroup.add(seam);
    scene.add(ballGroup);

    // Golden Trail Beads
    const TRAIL_COUNT = 8;
    const trailGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 10));
    const trailMeshes = [];
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      const mat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FBBF24',
          transparent: true,
          opacity: 0.0,
        })
      );
      const bead = new THREE.Mesh(trailGeo, mat);
      scene.add(bead);
      trailMeshes.push(bead);
    }

    // Impact Flash Ring
    const impactMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FDE047',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    const impactRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.24, 0.42, 32)), impactMat);
    impactRing.position.set(0.05, 0.96, 7.2);
    scene.add(impactRing);

    // Bezier Curves for Delivery -> Bounce -> Launch
    const curveDelivery = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.42, 2.05, -8.5),
      new THREE.Vector3(0.2, 1.45, -3.0),
      new THREE.Vector3(0.0, 0.24, 2.3)
    );
    const curveBounce = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.0, 0.24, 2.3),
      new THREE.Vector3(0.04, 0.72, 4.9),
      new THREE.Vector3(0.05, 0.96, 7.2)
    );
    const curveLaunch = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.05, 0.96, 7.2),
      new THREE.Vector3(1.1, 2.6, 11.4),
      new THREE.Vector3(4.52, 3.62, 15.85)
    );

    const getBallPositionAt = (t) => {
      if (t <= 0.3) {
        return curveDelivery.getPoint(Math.max(0, t / 0.3));
      }
      if (t <= 0.55) {
        return curveBounce.getPoint((t - 0.3) / 0.25);
      }
      const launchT = Math.min(1, (t - 0.55) / 0.3);
      return curveLaunch.getPoint(Math.pow(launchT, 1.18));
    };

    const updateScene = (rawProgress) => {
      const p = Math.max(0, Math.min(1, rawProgress));

      // Camera subtle dolly
      if (p < 0.55) {
        camera.position.set(4.8 - p * 0.4, 3.8 - p * 0.2, 16.4);
      } else {
        camera.position.set(4.58, 3.69, 16.4);
      }
      camera.lookAt(0, 1.1, 2.0);

      // Bowler wind-up & release
      if (p < 0.3) {
        const bp = p / 0.3;
        bowlerArmPivot.rotation.x = -Math.PI * 1.4 * bp;
        bowlerGroup.position.z = -9.5 + bp * 1.2;
      } else {
        bowlerArmPivot.rotation.x = -Math.PI * 1.4;
        bowlerGroup.position.z = -8.3;
      }

      // Batter stance & swing through impact (0.42 -> 0.62)
      if (p < 0.42) {
        batPivot.rotation.x = 0.35;
        batPivot.rotation.z = 0.15;
      } else if (p <= 0.62) {
        const sp = (p - 0.42) / 0.2;
        batPivot.rotation.x = 0.35 - sp * 1.65;
        batPivot.rotation.z = 0.15 - sp * 0.45;
      } else {
        batPivot.rotation.x = -1.3;
        batPivot.rotation.z = -0.3;
      }

      // Impact Flash Ring (0.50 -> 0.62)
      if (p >= 0.5 && p <= 0.62) {
        const ip = (p - 0.5) / 0.12;
        impactRing.visible = true;
        impactRing.scale.setScalar(1 + ip * 3.8);
        impactMat.opacity = Math.max(0, 0.9 * (1 - ip));
      } else {
        impactRing.visible = false;
        impactMat.opacity = 0;
      }

      // Ball position, scale-up near lens, and rapid seam spin
      const pos = getBallPositionAt(p);
      ballGroup.position.copy(pos);
      const scaleFactor = p > 0.72 ? 1 + Math.pow((p - 0.72) / 0.13, 1.8) * 1.7 : 1;
      ballGroup.scale.setScalar(scaleFactor);
      ballGroup.rotation.x = p * Math.PI * 14;
      ballGroup.rotation.z = p * Math.PI * 8;

      // Golden trail beads
      for (let i = 0; i < TRAIL_COUNT; i += 1) {
        const lagT = Math.max(0, p - (i + 1) * 0.016);
        const tp = getBallPositionAt(lagT);
        const bead = trailMeshes[i];
        bead.position.copy(tp);
        const fade = Math.max(0, (1 - i / TRAIL_COUNT) * 0.55);
        bead.material.opacity = p > 0.02 && p < 0.88 ? fade : 0;
        bead.scale.setScalar(1 - i * 0.08);
      }

      renderer.render(scene, camera);
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateScene(progressMotionValue.get());
    };

    updateScene(progressMotionValue.get());
    window.addEventListener('resize', handleResize);
    const unsubscribe = progressMotionValue.on('change', updateScene);

    return () => {
      window.removeEventListener('resize', handleResize);
      unsubscribe();
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressMotionValue, onWebGLError]);

  return <div ref={mountRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />;
}
