import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useEffect, useRef, useState } from 'react';
import type {
	Group,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	Texture,
} from 'three';
import type { SceneClock } from './clock';
import {
	createAuraTexture,
	createFallbackTexture,
	loadCoverTexture,
} from './coverTexture';
import { PALETTE } from './palette';
import { MAX_CARDS, SCENE_CAMERA, auraPose, cardPose } from './topTimeline';

export interface SceneCover {
	name: string;
	imageUrl: string | null;
}

/** Preloaded textures by image URL (export). null = failed to load. */
export type PreloadedTextures = ReadonlyMap<string, Texture | null>;

interface TopSceneProps {
	covers: SceneCover[];
	clock: SceneClock;
	/** false renders a single still frame (reduced motion). */
	animate: boolean;
	className?: string;
}

/** Glow frame colors; values above 1 feed the bloom pass. */
const GLOW_FIRST: [number, number, number] = [1.7, 1.15, 0.25]; // amber
const GLOW_REST: [number, number, number] = [0.3, 1.35, 1.25]; // teal

export default function TopScene({
	covers,
	clock,
	animate,
	className,
}: TopSceneProps) {
	return (
		<Canvas
			className={className}
			frameloop={animate ? 'always' : 'demand'}
			dpr={[1, 2]}
			camera={SCENE_CAMERA}
			gl={{ antialias: true }}
		>
			<TopSceneContents covers={covers} clock={clock} />
		</Canvas>
	);
}

/**
 * Everything inside the canvas. Shared by the live <Canvas> and the image
 * export, which renders it off screen at a fixed `t` with preloaded textures.
 */
export function TopSceneContents({
	covers,
	clock,
	textures,
}: {
	covers: SceneCover[];
	clock: SceneClock;
	textures?: PreloadedTextures;
}) {
	return (
		<>
			<color attach="background" args={[PALETTE.night]} />
			<FitCamera />
			{/* Shifted down so cards + arches are centered in the frame. */}
			<group position={[0, -1.05, 0]}>
				<Aura clock={clock} />
				{covers.slice(0, MAX_CARDS).map((cover, rank) => (
					<CoverCard
						key={`${rank}-${cover.name}-${cover.imageUrl ?? ''}`}
						cover={cover}
						rank={rank}
						clock={clock}
						textures={textures}
					/>
				))}
			</group>
			<EffectComposer>
				<Bloom mipmapBlur luminanceThreshold={0.9} intensity={0.85} />
			</EffectComposer>
		</>
	);
}

/** Half-width of the card arc (outer card edge), world units. */
const SCENE_HALF_WIDTH = 3.5;
const MIN_DISTANCE = 6.2;

/** Moves the camera back on narrow canvases so the whole arc fits. */
function FitCamera() {
	useFrame(({ camera, size }) => {
		const cam = camera as PerspectiveCamera;
		const halfFov = (cam.fov * Math.PI) / 360;
		const aspect = size.width / size.height;
		const distance = Math.max(
			MIN_DISTANCE,
			SCENE_HALF_WIDTH / (Math.tan(halfFov) * aspect),
		);
		if (Math.abs(cam.position.z - distance) > 1e-3) {
			cam.position.z = distance;
			cam.updateProjectionMatrix();
		}
	});
	return null;
}

/** Concentric arches behind the covers. */
function Aura({ clock }: { clock: SceneClock }) {
	const mesh = useRef<Mesh>(null);
	const [texture] = useState(createAuraTexture);
	useEffect(() => () => texture.dispose(), [texture]);

	useFrame(() => {
		const pose = auraPose(clock.getTime());
		const m = mesh.current;
		if (!m) return;
		m.scale.setScalar(pose.scale);
		(m.material as MeshBasicMaterial).opacity = pose.opacity;
	});

	return (
		<mesh ref={mesh} position={[0, 1.45, -2]}>
			<planeGeometry args={[8.2, 5.1]} />
			<meshBasicMaterial
				map={texture}
				transparent
				depthWrite={false}
				toneMapped={false}
			/>
		</mesh>
	);
}

function CoverCard({
	cover,
	rank,
	clock,
	textures,
}: {
	cover: SceneCover;
	rank: number;
	clock: SceneClock;
	textures?: PreloadedTextures;
}) {
	const group = useRef<Group>(null);
	const face = useRef<Mesh>(null);
	const glow = useRef<Mesh>(null);
	const texture = useCoverTexture(cover, textures);

	useFrame(() => {
		const pose = cardPose(clock.getTime(), rank);
		const g = group.current;
		if (!g) return;
		g.position.set(pose.x, pose.y, pose.z);
		g.rotation.y = pose.rotationY;
		g.scale.setScalar(pose.scale);
		for (const mesh of [face.current, glow.current]) {
			if (mesh) (mesh.material as MeshBasicMaterial).opacity = pose.opacity;
		}
	});

	return (
		<group ref={group}>
			<mesh ref={glow} position={[0, 0, -0.01]}>
				<planeGeometry args={[1.7, 1.7]} />
				<meshBasicMaterial
					color={rank === 0 ? GLOW_FIRST : GLOW_REST}
					toneMapped={false}
					transparent
				/>
			</mesh>
			<mesh ref={face}>
				<planeGeometry args={[1.6, 1.6]} />
				<meshBasicMaterial map={texture} toneMapped={false} transparent />
			</mesh>
		</group>
	);
}

/**
 * Generated texture right away, swapped for the real cover once loaded.
 * With `textures` (export), uses the preloaded one and loads nothing.
 */
function useCoverTexture(
	{ name, imageUrl }: SceneCover,
	textures?: PreloadedTextures,
): Texture {
	const preloaded = imageUrl ? textures?.get(imageUrl) : undefined;
	const [fallback] = useState(() => createFallbackTexture(name));
	const [loaded, setLoaded] = useState<Texture | null>(null);

	useEffect(() => {
		if (!imageUrl || preloaded !== undefined) return;
		let active = true;
		let result: Texture | null = null;
		loadCoverTexture(imageUrl).then((texture) => {
			result = texture;
			if (active) setLoaded(texture);
			else texture?.dispose();
		});
		return () => {
			active = false;
			result?.dispose();
		};
	}, [imageUrl, preloaded]);

	useEffect(() => () => fallback.dispose(), [fallback]);

	return preloaded ?? loaded ?? fallback;
}
