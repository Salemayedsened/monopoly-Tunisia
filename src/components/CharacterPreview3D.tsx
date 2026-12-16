import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TOKEN_META } from '../data/translations';
import {
  AccessoryId,
  CharacterAnimState,
  CharacterSkinId,
  Language,
  OutfitStyleId,
  PetCompanionId,
  TokenId,
} from '../types/game';
import { CharacterRig, createCharacterRig, updateCharacterAnimation } from '../three/characters';

interface CharacterPreview3DProps {
  token: TokenId;
  characterSkin?: CharacterSkinId;
  outfit?: OutfitStyleId;
  pet?: PetCompanionId;
  accessory?: AccessoryId;
  language: Language;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  token,
  characterSkin = 'classic',
  outfit = 'classic',
  pet = 'none',
  accessory = 'none',
  language,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [animMode, setAnimMode] = useState<CharacterAnimState>('idle');
  const animModeRef = useRef<CharacterAnimState>(animMode);
  animModeRef.current = animMode;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const w = container.clientWidth || 220;
    const h = container.clientHeight || 200;
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    camera.position.set(0, 1.15, 3.0);
    camera.lookAt(0, 0.72, 0);

    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x1e3a8a, 0.85);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.7);
    key.position.set(2.5, 4, 3);
    scene.add(key);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: 0xe6d2a8, roughness: 0.75 })
    );
    floor.position.y = -0.06;
    scene.add(floor);

    const rig = createCharacterRig(token, TOKEN_META[token].color, characterSkin, {
      outfit,
      pet,
      accessory,
    });
    rigRef.current = rig;
    scene.add(rig.root);

    const resizeObs = new ResizeObserver(() => {
      const nw = container.clientWidth || 220;
      const nh = container.clientHeight || 200;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      clock.getDelta();
      const elapsed = clock.getElapsedTime();
      if (rigRef.current) {
        updateCharacterAnimation(rigRef.current, animModeRef.current, elapsed);
        rigRef.current.root.rotation.y = Math.sin(elapsed * 0.65) * 0.45;
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Swap 3D character rig when selected token, skin, outfit, pet, or accessory changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
    }
    const nextRig = createCharacterRig(token, TOKEN_META[token].color, characterSkin, {
      outfit,
      pet,
      accessory,
    });
    rigRef.current = nextRig;
    scene.add(nextRig.root);
  }, [token, characterSkin, outfit, pet, accessory]);

  const meta = TOKEN_META[token];

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#E0F2FE] to-[#FAF7F0] border border-slate-200 p-3 flex flex-col sm:flex-row items-center gap-3">
      <div
        ref={mountRef}
        className="w-full sm:w-44 h-44 shrink-0 rounded-xl overflow-hidden bg-gradient-to-b from-sky-200/70 to-amber-100/60"
      />
      <div className="flex-1 min-w-0 text-center sm:text-start space-y-2">
        <div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 truncate">
            {meta.name[language]}
          </h3>
          <p className="text-xs font-semibold text-[#164E9F]">{meta.motto[language]}</p>
        </div>

        {/* Interactive animation & emote preview buttons */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
          {(['idle', 'walk', 'run', 'dance', 'laugh', 'wave', 'victory'] as CharacterAnimState[]).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAnimMode(mode)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize whitespace-nowrap transition-colors ${
                  animMode === mode
                    ? 'bg-[#164E9F] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {mode}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
