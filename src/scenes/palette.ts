/**
 * Scene colors. Mirrors the Midnight glass tokens in src/index.css (@theme);
 * WebGL cannot read CSS variables, so keep both in sync.
 */
export const PALETTE = {
	ink: '#07090e',
	night: '#0b0e14',
	glass: '#0a1a1e',
	snow: '#f2f5f5',
	teal: '#34d1c5',
	amber: '#f7b535',
	rose: '#e496a8',
	lilac: '#a99cf0',
	// Text and hairlines, for the 2D export.
	mist: '#7a8e90',
	mistLight: '#93a6a8',
	edge: '#2c4546',
} as const;

/** Arch colors, inner to outer (the "aura" behind the covers). */
export const AURA = [
	PALETTE.rose,
	PALETTE.lilac,
	PALETTE.teal,
	PALETTE.amber,
] as const;

const GRADIENTS: readonly (readonly [string, string])[] = [
	[PALETTE.teal, PALETTE.glass],
	[PALETTE.amber, PALETTE.glass],
	[PALETTE.rose, PALETTE.glass],
	[PALETTE.lilac, PALETTE.glass],
	[PALETTE.teal, PALETTE.lilac],
	[PALETTE.amber, PALETTE.rose],
];

/** FNV-1a: small, stable string hash. */
export function hashString(value: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < value.length; i++) {
		hash ^= value.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return hash >>> 0;
}

/**
 * Generated visual for items without an image: a gradient picked from the
 * name, so the same artist always gets the same colors.
 */
export function fallbackGradient(name: string): readonly [string, string] {
	return GRADIENTS[hashString(name.toLowerCase()) % GRADIENTS.length]!;
}

/** Up to two initials ("Daft Punk" -> "DP"); a note symbol if none. */
export function initials(name: string): string {
	const letters = name
		.split(/\s+/)
		.map((word) => word.match(/\p{L}|\p{N}/u)?.[0] ?? '')
		.filter(Boolean)
		.slice(0, 2)
		.join('');
	return letters ? letters.toLocaleUpperCase() : '♪';
}
