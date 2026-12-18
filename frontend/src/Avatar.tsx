import React, { Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { MathUtils } from "three";
function Ana({
  state,
  beat,
}: {
  state: string;
  beat: React.RefObject<number>;
}) {
  const { scene } = useGLTF("/ana.glb");
  const get = (name: string) => scene.getObjectByName(name)!;
  const reduced = React.useMemo(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime,
      listen = state === "Escuchando",
      talk = state === "Hablando",
      think = state === "Pensando";
    const smooth = (v: number, target: number) =>
      MathUtils.damp(v, target, 10, dt);
    const head = get("Cabeza"),
      arm = get("Saludo");
    arm.rotation.z = smooth(
      arm.rotation.z,
      reduced
        ? -2.92
        : t < 2.8
          ? -0.42 + 0.29 * Math.sin(t * 8)
          : talk
            ? -1.98 + 0.13 * Math.sin(t * 2.8)
            : listen
              ? -2.68
              : -2.92,
    );
    if (reduced) return;
    get("Torso").scale.y = 1 + 0.009 * Math.sin(t * 2);
    head.rotation.z = smooth(
      head.rotation.z,
      listen ? 0.13 : think ? -0.11 : 0.035 * Math.sin(t * 1.8),
    );
    head.rotation.y = smooth(
      head.rotation.y,
      think ? 0.28 : 0.046 * Math.sin(t * 1.6),
    );
    head.rotation.x = smooth(
      head.rotation.x,
      listen ? 0.1 : talk ? 0.045 * Math.sin(t * 5) : 0,
    );
    for (const i of [-1, 1]) {
      get("Ojo" + i).scale.y =
        1 - 0.96 * Math.pow(Math.max(0, Math.cos(t * 1.68)), 280);
      let brow = get("Ceja" + i);
      brow.position.y = smooth(
        brow.position.y,
        listen
          ? 0.198
          : think
            ? 0.16 + i * 0.024
            : talk
              ? 0.17 + 0.012 * Math.sin(t * 4)
              : 0.158,
      );
    }
    const word = Math.exp(-Math.max(0, performance.now() - beat.current) / 100);
    get("Boca").scale.y = smooth(
      get("Boca").scale.y,
      talk
        ? 0.021 + 0.037 * (0.5 + 0.5 * Math.sin(t * 29)) + 0.03 * word
        : 0.019,
    );
  });
  return <primitive object={scene} position={[0, -1.19, 0]} />;
}
class Safe extends React.Component<{ children: React.ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p>Vista 3D no disponible. Puede continuar por texto.</p>
    ) : (
      this.props.children
    );
  }
}
export default function Avatar(props: {
  state: string;
  beat: React.RefObject<number>;
}) {
  return (
    <Safe>
      <div className="stage" aria-hidden>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 5.4], fov: 28 }}
          gl={{ antialias: true }}
        >
          <ambientLight intensity={1.65} />
          <directionalLight position={[-3, 5, 4]} intensity={2.3} />
          <Suspense fallback={null}>
            <Ana {...props} />
          </Suspense>
        </Canvas>
      </div>
    </Safe>
  );
}
