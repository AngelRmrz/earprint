import { Accordion } from 'radix-ui';
import { RankedList, type RankedItem } from './RankedList';

export interface ListSection {
	id: string;
	title: string;
	items: RankedItem[];
}

/** Collapsible ranked lists ("Artistas +", "Álbumes +"). */
export function ListAccordion({
	sections,
	defaultOpen,
}: {
	sections: ListSection[];
	defaultOpen?: string;
}) {
	return (
		<Accordion.Root
			type="single"
			collapsible
			defaultValue={defaultOpen}
			className="divide-y divide-edge/70"
		>
			{sections.map((section) => (
				<Accordion.Item key={section.id} value={section.id}>
					<Accordion.Header>
						<Accordion.Trigger className="group flex w-full items-center justify-between py-3 text-left font-semibold text-snow hover:text-teal">
							{section.title}
							<span
								aria-hidden="true"
								className="text-xl leading-none text-mist transition-transform group-data-[state=open]:rotate-45 group-data-[state=open]:text-teal"
							>
								+
							</span>
						</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Content className="pb-4">
						<RankedList items={section.items} />
					</Accordion.Content>
				</Accordion.Item>
			))}
		</Accordion.Root>
	);
}
