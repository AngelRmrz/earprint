import { Dialog } from 'radix-ui';
import type { PhotoCredit } from '../credits';

const link =
	'underline decoration-edge underline-offset-2 hover:text-teal hover:decoration-teal';

/**
 * In-app credits for the artist photos (Commons licenses require them):
 * a Radix Dialog listing author, license and source of every photo shown.
 */
export function PhotoCredits({ credits }: { credits: PhotoCredit[] }) {
	if (credits.length === 0) return null;
	return (
		<Dialog.Root>
			<Dialog.Trigger className="text-sm text-mist underline decoration-edge underline-offset-2 hover:text-teal hover:decoration-teal">
				Créditos de fotos
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm" />
				<Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[85svh] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col rounded-card glass p-6 focus:outline-none">
					<Dialog.Title className="text-xl font-bold tracking-tight text-snow">
						Créditos de fotos
					</Dialog.Title>
					<Dialog.Description className="mt-1 text-sm text-mist-light">
						Fotos de artistas de Wikimedia Commons, vía Wikidata. Las portadas
						vienen de Last.fm.
					</Dialog.Description>
					<ul className="mt-5 -mr-2 space-y-4 overflow-y-auto pr-2">
						{credits.map(({ artist, photo }) => (
							<li key={artist} className="text-sm">
								<p className="font-semibold text-snow">{artist}</p>
								<p className="text-mist-light">
									<a
										href={photo.pageUrl}
										target="_blank"
										rel="noopener noreferrer"
										className={link}
									>
										{photo.file}
									</a>
									{photo.author && <> · {photo.author}</>} ·{' '}
									{photo.licenseUrl ? (
										<a
											href={photo.licenseUrl}
											target="_blank"
											rel="noopener noreferrer license"
											className={link}
										>
											{photo.license}
										</a>
									) : (
										photo.license
									)}
								</p>
							</li>
						))}
					</ul>
					<Dialog.Close className="mt-6 self-end rounded-full glass px-5 py-2 text-sm font-medium text-snow hover:border-teal hover:text-teal">
						Cerrar
					</Dialog.Close>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
