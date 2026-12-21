// FormForge — the 3D training simulator (React Three Fiber).
// Ported from the original repository's website/src/game/FormForge.tsx and
// adapted to this app's shadcn/ui components and design tokens.
// A stylised trainee performs Chair-to-Stand reps under your tempo control.
// Hold SPACE (or the on-screen button) to descend; release to rise and score
// the rep. Depth, tempo and streaks are graded with the book&apos;s traffic lights.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  CHALLENGES,
  createGame,
  press,
  releaseTick,
  DEPTH_MIN_GREEN,
  DEPTH_MAX,
  gradePercent,
  type Challenge,
  type GameState,
} from "./engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* ── 3D trainee ─────────────────────────────────────────────────────── */

const HIP_BASE = 0.98;

function Trainee({ gameRef }: { gameRef: React.MutableRefObject<GameState> }) {
  const hips = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const thighL = useRef<THREE.Group>(null);
  const thighR = useRef<THREE.Group>(null);
  const shinL = useRef<THREE.Group>(null);
  const shinR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const aura = useRef<THREE.Mesh>(null);
  const shirtColor = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((_, delta) => {
    const s = gameRef.current;
    const d = s.depth;
    const drop = d * 0.52;
    const flash = s.feedbackFlash;

    if (hips.current) {
      hips.current.position.y = HIP_BASE - drop;
      hips.current.position.z = d * 0.34; // hips travel back over the chair
    }
    const torsoPitch = 0.06 + d * 0.42;
    if (torso.current) torso.current.rotation.x = torsoPitch;
    const thigh = 0.12 + d * 1.86;
    for (const t of [thighL, thighR]) {
      if (t.current) t.current.rotation.x = thigh;
    }
    const shin = -(0.05 + d * 1.78);
    for (const sh of [shinL, shinR]) {
      if (sh.current) sh.current.rotation.x = shin;
    }
    const arm = -0.15 - d * 1.35;
    for (const a of [armL, armR]) {
      if (a.current) a.current.rotation.x = arm;
    }
    if (aura.current) {
      const mat = aura.current.material as THREE.MeshBasicMaterial;
      mat.opacity = flash ? 0.34 : 0.10;
      aura.current.position.y = 1.0 + Math.sin(performance.now() / 400) * 0.02;
    }
    if (shirtColor.current) {
      shirtColor.current.color.set(flash === "red" ? "#e2725b" : flash === "yellow" ? "#d98e2b" : "#2a7a65");
    }
    // decay the flash
    if (flash && Math.random() < delta * 0.9) s.feedbackFlash = null;
  });

  const skin = "#e8b48c";
  const dark = "#26403a";

  return (
    <group>
      {/* glow aura above the head — flashes with feedback */}
      <mesh ref={aura} position={[0, 1.0, 0]}>
        <sphereGeometry args={[0.34, 16, 16]} />
        <meshBasicMaterial color="#3ddbb5" transparent opacity={0.1} />
      </mesh>

      <group ref={hips} position={[0, HIP_BASE, 0]}>
        {/* pelvis */}
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[0.42, 0.22, 0.26]} />
          <meshStandardMaterial color={dark} />
        </mesh>
        {/* torso */}
        <group ref={torso} position={[0, 0.08, 0]}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[0.46, 0.6, 0.26]} />
            <meshStandardMaterial ref={shirtColor} color="#2a7a65" />
          </mesh>
          {/* head */}
          <mesh position={[0, 0.82, 0.02]} castShadow>
            <sphereGeometry args={[0.17, 20, 20]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          {/* sweatband */}
          <mesh position={[0, 0.88, 0.02]}>
            <torusGeometry args={[0.16, 0.03, 10, 24]} />
            <meshStandardMaterial color="#edf5f2" />
          </mesh>
          {/* arms */}
          <group ref={armL} position={[-0.29, 0.52, 0]}>
            <mesh position={[0, -0.26, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.42, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
          </group>
          <group ref={armR} position={[0.29, 0.52, 0]}>
            <mesh position={[0, -0.26, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.42, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
          </group>
        </group>
        {/* thighs + shins + feet */}
        {[[-0.13, thighL, shinL], [0.13, thighR, shinR]].map(([x, thighRef, shinRef], i) => (
          <group key={i}>
            <group ref={thighRef as React.RefObject<THREE.Group>} position={[x as number, -0.14, 0]}>
              <mesh position={[0, -0.24, 0]} castShadow>
                <capsuleGeometry args={[0.095, 0.34, 4, 8]} />
                <meshStandardMaterial color="#35544b" />
              </mesh>
              <group ref={shinRef as React.RefObject<THREE.Group>} position={[0, -0.46, 0]}>
                <mesh position={[0, -0.22, 0]} castShadow>
                  <capsuleGeometry args={[0.08, 0.32, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                <mesh position={[0, -0.42, 0.05]} castShadow>
                  <boxGeometry args={[0.16, 0.09, 0.3]} />
                  <meshStandardMaterial color="#f4f1e9" />
                </mesh>
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

function Chair({ z }: { z: number }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.07, 0.55]} />
        <meshStandardMaterial color="#d9a05b" />
      </mesh>
      <mesh position={[0, 0.72, -0.26]} castShadow>
        <boxGeometry args={[0.62, 0.55, 0.06]} />
        <meshStandardMaterial color="#c98f4c" />
      </mesh>
      {[[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]].map(([x, zz], i) => (
        <mesh key={i} position={[x, 0.21, zz]}>
          <boxGeometry args={[0.07, 0.42, 0.07]} />
          <meshStandardMaterial color="#a9783f" />
        </mesh>
      ))}
    </group>
  );
}

function Room() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#e9e2d4" />
      </mesh>
      <mesh position={[0, 3, -5.4]}>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#dbe8e2" />
      </mesh>
      <mesh position={[0, 3, 5.4]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#dbe8e2" />
      </mesh>
      {/* rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.1]}>
        <circleGeometry args={[2.4, 40]} />
        <meshStandardMaterial color="#d5efe5" />
      </mesh>
      {/* water bottle buddy */}
      <group position={[1.3, 0, -0.9]}>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.28, 14]} />
          <meshStandardMaterial color="#7fc3ae" />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial color="#14352b" />
        </mesh>
      </group>
      <ContactShadows position={[0, 0.01, 0]} opacity={0.35} scale={9} blur={2.4} far={3} />
    </group>
  );
}

/* ── HUD ────────────────────────────────────────────────────────────── */

interface Hud {
  phase: string;
  repIndex: number;
  depth: number;
  targetDepth: number;
  score: number;
  streak: number;
  feedback: string | null;
  finished: boolean;
  grade: number | null;
  bestStreak: number;
}

function depthColor(d: number): string {
  if (d < DEPTH_MIN_GREEN) return "#d98e2b";
  if (d > DEPTH_MAX) return "#e2725b";
  return "#2a7a65";
}

/* ── Game page component ────────────────────────────────────────────── */

export default function FormForge() {
  const [challenge, setChallenge] = useState<Challenge>(CHALLENGES[0]);
  const [running, setRunning] = useState(false);
  const [hud, setHud] = useState<Hud>({
    phase: "ready",
    repIndex: 0,
    depth: 0,
    targetDepth: 0,
    score: 0,
    streak: 0,
    feedback: CHALLENGES[0].tip,
    finished: false,
    grade: null,
    bestStreak: 0,
  });
  // Deterministic initial state; real timestamps are set by reset()/start() in handlers.
  const gameRef = useRef<GameState>(createGame(CHALLENGES[0], 0));
  const heldRef = useRef(false);

  const reset = useCallback(
    (ch: Challenge) => {
      gameRef.current = createGame(ch, performance.now());
      setRunning(false);
      setHud({
        phase: "ready",
        repIndex: 0,
        depth: 0,
        targetDepth: 0,
        score: 0,
        streak: 0,
        feedback: ch.tip,
        finished: false,
        grade: null,
        bestStreak: 0,
      });
    },
    [],
  );

  const pickChallenge = useCallback(
    (ch: Challenge) => {
      setChallenge(ch);
      reset(ch);
    },
    [reset],
  );

  const start = useCallback(() => {
    reset(challenge);
    setRunning(true);
  }, [challenge, reset]);

  // keyboard controls
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && running && !e.repeat) {
        e.preventDefault();
        heldRef.current = true;
        press(gameRef.current, performance.now());
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        heldRef.current = false;
        releaseTick(gameRef.current, performance.now(), 0.016);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [running]);

  // HUD pump + engine ticking while running
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let lastPush = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = gameRef.current;
      if (heldRef.current) {
        press(s, now);
      } else {
        releaseTick(s, now, dt);
      }
      if (now - lastPush > 120) {
        lastPush = now;
        setHud({
          phase: s.phase,
          repIndex: s.repIndex,
          depth: s.depth,
          targetDepth: s.targetDepth,
          score: s.score,
          streak: s.streak,
          feedback: s.lastFeedback,
          finished: s.finished,
          grade: null,
          bestStreak: s.bestStreak,
        });
        if (s.finished) {
          setRunning(false);
          setHud((prev) => ({ ...prev, finished: true, grade: gradePercent(s), bestStreak: s.bestStreak }));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const holdHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      heldRef.current = true;
      press(gameRef.current, performance.now());
    },
    onPointerUp: () => {
      heldRef.current = false;
      releaseTick(gameRef.current, performance.now(), 0.016);
    },
    onPointerLeave: () => {
      if (heldRef.current) {
        heldRef.current = false;
        releaseTick(gameRef.current, performance.now(), 0.016);
      }
    },
  };

  const phaseLabel: Record<string, string> = {
    rest: "Ready — hold to descend",
    down: "DESCEND (hips back)",
    hold: "TAP & SQUEEZE",
    up: "RISE (drive mid-foot)",
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-foreground">FormForge 3D</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            The Chair-to-Stand under your tempo control. Hold to descend, release to rise — the
            simulator grades depth and tempo with the book&apos;s traffic lights, and rushed reps cost
            you points exactly like they cost you tendons.
          </p>
        </div>
        <Badge variant="secondary">React Three Fiber · Chapter 2 tempo rules</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* ── Scene ── */}
        <Card className="overflow-hidden">
          <div className="relative h-[420px] w-full bg-muted/40 sm:h-[480px]">
            <Canvas shadows camera={{ position: [3.6, 2.2, 4.6], fov: 42 }} dpr={[1, 1.75]}>
              <color attach="background" args={["#f2ede2"]} />
              <hemisphereLight intensity={0.75} groundColor="#c9b896" />
              <directionalLight
                position={[4, 6, 4]}
                intensity={1.4}
                castShadow
                shadow-mapSize={[1024, 1024]}
              />
              <Room />
              <Chair z={-0.72} />
              <Trainee gameRef={gameRef} />
              <OrbitControls
                enablePan={false}
                minDistance={3.2}
                maxDistance={8}
                minPolarAngle={0.5}
                maxPolarAngle={1.45}
                target={[0, 1.0, 0]}
              />
            </Canvas>

            {/* depth gauge overlay */}
            <div className="pointer-events-none absolute left-4 top-4 flex h-64 w-9 flex-col-reverse rounded-full border border-border bg-white/85 p-1 shadow-sm">
              <div
                className="w-full rounded-full transition-[height] duration-75"
                style={{
                  height: `${Math.min(100, hud.depth * 100)}%`,
                  background: depthColor(hud.depth),
                }}
              />
              <div
                className="absolute w-full border-t-2 border-dashed border-primary"
                style={{ bottom: `${DEPTH_MIN_GREEN * 100}%` }}
              />
            </div>
            <p className="pointer-events-none absolute left-14 top-4 rounded-lg bg-white/85 px-2 py-1 text-[11px] font-semibold text-foreground shadow-sm">
              depth · dashed line = honest range
            </p>

            {/* phase banner */}
            <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-xl bg-foreground/90 px-4 py-2 text-center text-white shadow-sm">
              <p className="text-xs uppercase tracking-wider text-background/70">{hud.phase}</p>
              <p className="text-sm font-bold">{phaseLabel[hud.phase] ?? "…"}</p>
            </div>

            {/* feedback toast */}
            {hud.feedback && !hud.finished && (
              <div
                className={cn(
                  "pointer-events-none absolute bottom-4 left-1/2 max-w-[85%] -translate-x-1/2 rounded-xl px-4 py-2 text-center text-sm font-medium shadow-sm",
                  hud.phase === "down" && "bg-amber-50 text-amber-800",
                  (hud.phase === "hold" || hud.phase === "up") && "bg-white text-foreground",
                  hud.phase === "rest" && "bg-primary text-primary-foreground",
                )}
              >
                {hud.feedback}
              </div>
            )}

            {/* hold button (touch friendly) */}
            {running && (
              <button
                {...holdHandlers}
                className="absolute bottom-4 right-4 h-20 w-20 select-none touch-none rounded-full bg-[#e2725b] text-sm font-bold text-white shadow-sm transition-transform active:scale-95"
              >
                HOLD
                <br />
                (SPACE)
              </button>
            )}
            {!running && (
              <div className="absolute bottom-4 right-4 flex gap-2">
                <Button onClick={start} variant="destructive">
                  {hud.finished ? "Train again" : hud.repIndex > 0 ? "Resume" : "Start set"}
                </Button>
                <Button onClick={() => reset(challenge)} variant="outline">
                  Reset
                </Button>
              </div>
            )}
          </div>
        </Card>

        {/* ── Side panel ── */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Session</CardTitle>
              <CardDescription>{challenge.name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-muted/40 p-2">
                  <p className="text-[11px] uppercase text-muted-foreground">Score</p>
                  <p className="text-lg font-bold text-foreground">{hud.score}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-2">
                  <p className="text-[11px] uppercase text-muted-foreground">Rep</p>
                  <p className="text-lg font-bold text-foreground">
                    {Math.min(hud.repIndex + (running ? 1 : 0), challenge.reps)}/{challenge.reps}
                  </p>
                </div>
                <div className="rounded-lg bg-muted/40 p-2">
                  <p className="text-[11px] uppercase text-muted-foreground">Streak</p>
                  <p className="text-lg font-bold text-foreground">{hud.streak}</p>
                </div>
              </div>
              <div className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">Cue</p>
                <p>{challenge.cue}</p>
                <p className="mt-2 font-semibold text-foreground">Metronome</p>
                <p>
                  down {challenge.downSecs}s → hold {challenge.holdSecs}s → up {challenge.upSecs}s ±
                  {challenge.tolerance}s
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Challenges</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {CHALLENGES.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => pickChallenge(ch)}
                  className={cn(
                    "w-full rounded-lg border p-3 text-left transition-colors",
                    ch.id === challenge.id
                      ? "border-primary bg-muted/40"
                      : "border-border hover:bg-muted/60",
                  )}
                >
                  <p className="text-sm font-semibold text-foreground">{ch.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{ch.blurb}</p>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {hud.finished ? "Set complete" : "Traffic lights"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {hud.finished ? (
                <>
                  <p className="text-2xl font-bold text-foreground">{hud.grade}% of possible score</p>
                  <p className="text-muted-foreground">
                    Streak best: {hud.bestStreak}. {(hud.grade ?? 0) >= 85 ? "Coach-approved tempo — carry this rhythm to your real chair." : (hud.grade ?? 0) >= 60 ? "Solid. Watch the yellow-light feedback and slow the descent." : "No shame in yellow — regress the tempo (First Contact) and rebuild."}
                  </p>
                  <Button onClick={start} className="w-full" variant="destructive">
                    Run it again
                  </Button>
                </>
              ) : (
                <>
                  <p><span className="mr-1 inline-block h-3 w-3 rounded-full bg-[#3f9e6e]" /> Green — clean rep, full points.</p>
                  <p><span className="mr-1 inline-block h-3 w-3 rounded-full bg-amber-500" /> Yellow — timing off, keep the streak alive.</p>
                  <p><span className="mr-1 inline-block h-3 w-3 rounded-full bg-[#e2725b]" /> Red — depth fault, reset and regress.</p>
                  <p className="text-xs text-muted-foreground">
                    Every rule here is Chapter 2&apos;s tempo ladder, validated in code by the{" "}
                    <Link className="underline" href="/plan">Planner</Link> and built step by step in the{" "}
                    <Link className="underline" href="/academies">tutorials</Link>.
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
