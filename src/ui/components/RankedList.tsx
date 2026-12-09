import { motion } from 'motion/react';
import { Cover } from './Cover';

export interface RankedItem {
	key: string;
	name: string;
	subtitle?: string;
	playcount: number;
	imageUrl: string | null;
}

const plays = new Intl.NumberFormat('es');

/** Numbered list with covers and play counts. */
export function RankedList({ items }: { items: RankedItem[] }) {
	return (
		<ol className="space-y-3">
			{items.map((item, i) => (
				<motion.li
					key={item.key}
					initial={{ opacity: 0, y: 6 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.03 * i, duration: 0.25 }}
					className="flex items-center gap-3"
				>
					<span
						className={`w-5 shrink-0 text-right text-sm font-bold tabular-nums ${i === 0 ? 'text-amber' : 'text-mist'}`}
					>
						{i + 1}
					</span>
					<Cover
						name={item.name}
						imageUrl={item.imageUrl}
						className="w-10 shrink-0 rounded-lg text-sm"
					/>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium text-snow">
							{item.name}
						</p>
						{item.subtitle && (
							<p className="truncate text-xs text-mist">{item.subtitle}</p>
						)}
					</div>
					<span className="shrink-0 text-xs text-mist tabular-nums">
						{plays.format(item.playcount)}
					</span>
				</motion.li>
			))}
		</ol>
	);
}
