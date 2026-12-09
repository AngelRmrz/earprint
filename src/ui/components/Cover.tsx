import { useState } from 'react';
import { fallbackGradient, initials } from '../../scenes/palette';

interface CoverProps {
	name: string;
	imageUrl: string | null;
	className?: string;
}

/** Square cover image; generated gradient + initials if missing or broken. */
export function Cover({ name, imageUrl, className = '' }: CoverProps) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const showImage = imageUrl !== null && imageUrl !== failedUrl;

	if (showImage) {
		return (
			<img
				src={imageUrl}
				alt=""
				crossOrigin="anonymous"
				loading="lazy"
				decoding="async"
				onError={() => setFailedUrl(imageUrl)}
				className={`aspect-square object-cover ${className}`}
			/>
		);
	}

	const [from, to] = fallbackGradient(name);
	return (
		<div
			aria-hidden="true"
			className={`grid aspect-square place-items-center font-display font-semibold text-milk/90 ${className}`}
			style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
		>
			<span className="text-[0.9em]">{initials(name)}</span>
		</div>
	);
}
