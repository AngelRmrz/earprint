import { motion } from 'motion/react';
import { Cover } from './Cover';

export interface RankedItem {
	key: string;
	name: string;
	subtitle?: string;
	playcount: number;
	imageUrl: string | null;
}

interface RankedListProps {
	title: string;
	items: RankedItem[];
}

const plays = new Intl.NumberFormat('en');

export function RankedList({ title, items }: RankedListProps) {
	return (
		<section className="rounded-bubble bg-grape-raised p-5">
			<h2 className="mb-4 font-display text-xl font-semibold text-milk">
				{title}
			</h2>
			<ol className="space-y-3">
				{items.map((item, i) => (
					<motion.li
						key={item.key}
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.04 * i, duration: 0.3 }}
						className="flex items-center gap-3"
					>
						<span className="w-6 shrink-0 text-right font-display text-lg font-semibold text-cyber">
							{i + 1}
						</span>
						<Cover
							name={item.name}
							imageUrl={item.imageUrl}
							className="w-11 shrink-0 rounded-lg text-sm"
						/>
						<div className="min-w-0 flex-1">
							<p className="truncate font-medium text-milk">{item.name}</p>
							{item.subtitle && (
								<p className="truncate text-sm text-lilac-muted">
									{item.subtitle}
								</p>
							)}
						</div>
						<span className="shrink-0 text-sm text-lilac-muted tabular-nums">
							{plays.format(item.playcount)}
						</span>
					</motion.li>
				))}
			</ol>
		</section>
	);
}
