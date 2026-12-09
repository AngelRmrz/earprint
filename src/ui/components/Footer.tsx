export function Footer() {
	return (
		<footer className="mx-auto max-w-3xl px-6 py-10 text-center text-xs text-lilac-muted">
			<p>
				Listening data from{' '}
				<a
					href="https://www.last.fm"
					target="_blank"
					rel="noreferrer"
					className="underline hover:text-cyber"
				>
					Last.fm
				</a>
				. earprint reads public data only and never asks for passwords.
				Everything is processed in your browser.
			</p>
			<p className="mt-2">
				earprint is not affiliated with, endorsed by, or sponsored by Last.fm,
				Spotify, Qobuz, Apple or any other music service. All trademarks belong
				to their owners.
			</p>
		</footer>
	);
}
