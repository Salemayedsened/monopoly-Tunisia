import * as THREE from 'three';

export type ParticleBurstKind = 'gold' | 'dust' | 'alert';

interface ParticleItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  spin: number;
  active: boolean;
}

export interface Particles3DSystem {
  group: THREE.Group;
  burst: (x: number, y: number, z: number, kind: ParticleBurstKind, count?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function createParticles3D(): Particles3DSystem {
  const group = new THREE.Group();
  const poolSize = 48;

  const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10);
  const dustGeo = new THREE.SphereGeometry(0.09, 6, 6);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.85,
  });
  const dustMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.9,
    transparent: true,
    opacity: 0.85,
  });
  const alertMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.3,
    roughness: 0.5,
  });

  const pool: ParticleItem[] = [];
  for (let i = 0; i < poolSize; i++) {
    const mesh = new THREE.Mesh(coinGeo, goldMat);
    mesh.visible = false;
    group.add(mesh);
    pool.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.9,
      spin: 8,
      active: false,
    });
  }

  const burst = (x: number, y: number, z: number, kind: ParticleBurstKind, count = 14) => {
    let spawned = 0;
    for (let i = 0; i < pool.length && spawned < count; i++) {
      const p = pool[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = kind === 'dust' ? 0.45 : 0.95;
      p.spin = (Math.random() - 0.5) * 14;

      p.mesh.geometry = kind === 'gold' ? coinGeo : dustGeo;
      p.mesh.material = kind === 'gold' ? goldMat : kind === 'alert' ? alertMat : dustMat;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(kind === 'dust' ? 0.9 : 1);
      p.mesh.visible = true;

      const angle = Math.random() * Math.PI * 2;
      const speed = kind === 'dust' ? 1.2 + Math.random() * 1.6 : 1.4 + Math.random() * 2.4;
      p.vx = Math.cos(angle) * speed;
      p.vz = Math.sin(angle) * speed;
      p.vy = kind === 'dust' ? 1.1 + Math.random() * 1.1 : 3.2 + Math.random() * 2.6;
      spawned++;
    }
  };

  const update = (dt: number) => {
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.24, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * 0.8 * dt;
      const remain = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.15, remain));
    }
  };

  const dispose = () => {
    coinGeo.dispose();
    dustGeo.dispose();
    goldMat.dispose();
    dustMat.dispose();
    alertMat.dispose();
  };

  return { group, burst, update, dispose };
}
