import { useState } from 'react';
import { fallbackGradient, initials } from '../../scenes/palette';

interface CoverProps {
	name: string;
	imageUrl: string | null;
	/**
	 * cover: album art, centered. photo: artist photo, cropped towards the
	 * top third, where faces usually are.
	 */
	kind?: 'cover' | 'photo';
	className?: string;
}

/** Square image; generated gradient + initials if missing or broken. */
export function Cover({
	name,
	imageUrl,
	kind = 'cover',
	className = '',
}: CoverProps) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
	const showImage = imageUrl !== null && imageUrl !== failedUrl;

	if (showImage) {
		return (
			<img
				src={imageUrl}
				alt=""
				crossOrigin="anonymous"
				loading="lazy"
				decoding="async"
				onLoad={() => setLoadedUrl(imageUrl)}
				onError={() => setFailedUrl(imageUrl)}
				// Sheen placeholder until the image arrives.
				className={`aspect-square object-cover ${kind === 'photo' ? 'object-[50%_25%]' : ''} ${loadedUrl === imageUrl ? '' : 'skeleton'} ${className}`}
			/>
		);
	}

	const [from, to] = fallbackGradient(name);
	return (
		<div
			aria-hidden="true"
			className={`grid aspect-square place-items-center font-extrabold text-snow/90 ${className}`}
			style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
		>
			<span className="text-[0.9em]">{initials(name)}</span>
		</div>
	);
}
