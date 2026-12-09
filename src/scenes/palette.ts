/**
 * Scene colors. Mirrors the Bubblegum cyber tokens in src/index.css (@theme);
 * WebGL cannot read CSS variables, so keep both in sync.
 */
export const PALETTE = {
	grape: '#1a0b2e',
	grapeRaised: '#26123f',
	bubblegum: '#ff3ea5',
	cyber: '#6ee7ff',
	lilac: '#c8a2ff',
	milk: '#ffffff',
} as const;

const GRADIENTS: readonly (readonly [string, string])[] = [
	[PALETTE.bubblegum, PALETTE.lilac],
	[PALETTE.cyber, PALETTE.lilac],
	[PALETTE.bubblegum, PALETTE.cyber],
	[PALETTE.lilac, PALETTE.grapeRaised],
	[PALETTE.cyber, PALETTE.grapeRaised],
	[PALETTE.bubblegum, PALETTE.grapeRaised],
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
