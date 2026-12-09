import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: 'primary' | 'ghost';
}

const VARIANTS = {
	// Grape text on the pink/lilac gradient: 5.7:1 to 8.9:1 contrast.
	primary:
		'bg-bubble font-semibold text-grape shadow-glow-pink hover:brightness-110',
	ghost:
		'border border-lilac-muted text-lilac hover:border-cyber hover:text-cyber',
};

export function Button({
	variant = 'primary',
	className = '',
	type = 'button',
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={`rounded-bubble px-5 py-2.5 transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
			{...props}
		/>
	);
}
