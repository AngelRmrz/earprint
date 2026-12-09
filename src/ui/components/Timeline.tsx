import { motion } from 'motion/react';

export interface TimelineItem {
	key: string;
	name: string;
	subtitle: string;
}

/**
 * Vertical "most played" timeline: a hairline with dots, the #1 entry
 * highlighted with an amber dot and bright text.
 */
export function Timeline({ items }: { items: TimelineItem[] }) {
	return (
		<ol className="relative space-y-5 pr-6 text-right">
			<span
				aria-hidden="true"
				className="absolute top-2 right-[5px] bottom-2 w-px bg-edge"
			/>
			{items.map((item, i) => {
				const first = i === 0;
				return (
					<motion.li
						key={item.key}
						initial={{ opacity: 0, x: 8 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ delay: 0.04 * i, duration: 0.3 }}
						className="relative"
					>
						<span
							aria-hidden="true"
							className={`absolute top-1.5 -right-6 size-[11px] rounded-full border-2 ${first ? 'border-amber bg-amber shadow-[0_0_12px_rgb(247_181_53/0.7)]' : 'border-edge bg-night'}`}
						/>
						<p
							className={`truncate text-sm ${first ? 'font-semibold text-snow' : 'text-mist-light'}`}
						>
							{item.name}
						</p>
						<p
							className={`truncate text-xs ${first ? 'text-amber' : 'text-mist'}`}
						>
							{item.subtitle}
						</p>
					</motion.li>
				);
			})}
		</ol>
	);
}
