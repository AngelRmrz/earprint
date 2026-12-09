import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useEffect, useRef, useState } from 'react';
import type { Group, Mesh, MeshBasicMaterial, Texture } from 'three';
import type { SceneClock } from './clock';
import { createFallbackTexture, loadCoverTexture } from './coverTexture';
import { PALETTE } from './palette';
import { MAX_CARDS, cardPose } from './topTimeline';

export interface SceneCover {
	name: string;
	imageUrl: string | null;
}

interface TopSceneProps {
	covers: SceneCover[];
	clock: SceneClock;
	/** false renders a single still frame (reduced motion). */
	animate: boolean;
	className?: string;
}

/** Glow frame colors; values above 1 feed the bloom pass. */
const GLOW_FIRST: [number, number, number] = [2.2, 0.45, 1.3]; // bubblegum
const GLOW_REST: [number, number, number] = [0.6, 1.6, 2.0]; // cyber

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
			camera={{ position: [0, 0.1, 6.2], fov: 45 }}
			gl={{ antialias: true }}
		>
			<color attach="background" args={[PALETTE.grape]} />
			{covers.slice(0, MAX_CARDS).map((cover, rank) => (
				<CoverCard
					key={`${rank}-${cover.name}-${cover.imageUrl ?? ''}`}
					cover={cover}
					rank={rank}
					clock={clock}
				/>
			))}
			<EffectComposer>
				<Bloom mipmapBlur luminanceThreshold={0.9} intensity={0.85} />
			</EffectComposer>
		</Canvas>
	);
}

function CoverCard({
	cover,
	rank,
	clock,
}: {
	cover: SceneCover;
	rank: number;
	clock: SceneClock;
}) {
	const group = useRef<Group>(null);
	const face = useRef<Mesh>(null);
	const glow = useRef<Mesh>(null);
	const texture = useCoverTexture(cover);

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
				<planeGeometry args={[1.78, 1.78]} />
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

/** Generated texture right away, swapped for the real cover once loaded. */
function useCoverTexture({ name, imageUrl }: SceneCover): Texture {
	const [fallback] = useState(() => createFallbackTexture(name));
	const [loaded, setLoaded] = useState<Texture | null>(null);

	useEffect(() => {
		if (!imageUrl) return;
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
	}, [imageUrl]);

	useEffect(() => () => fallback.dispose(), [fallback]);

	return loaded ?? fallback;
}
