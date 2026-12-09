import { Slot } from 'radix-ui';
import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: 'primary' | 'ghost';
	/**
	 * Render the child element (e.g. a router <Link>) with the button styles
	 * instead of a <button>, so navigation stays a real link.
	 */
	asChild?: boolean;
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
	asChild = false,
	className = '',
	type = 'button',
	...props
}: ButtonProps) {
	const classes = `inline-block rounded-bubble px-5 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`;
	if (asChild) return <Slot.Root className={classes} {...props} />;
	return <button type={type} className={classes} {...props} />;
}
