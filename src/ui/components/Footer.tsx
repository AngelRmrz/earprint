export function Footer() {
	return (
		<footer className="mx-auto max-w-3xl px-6 py-10 text-center text-xs text-lilac-muted">
			<p>
				Datos de escucha de{' '}
				<a
					href="https://www.last.fm"
					target="_blank"
					rel="noreferrer"
					className="underline hover:text-cyber"
				>
					Last.fm
				</a>
				. earprint solo lee datos públicos y nunca te pide contraseñas. Todo se
				procesa en tu navegador.
			</p>
			<p className="mt-2">
				earprint no está afiliado, respaldado ni patrocinado por Last.fm,
				Spotify, Qobuz, Apple ni ningún otro servicio de música. Todas las
				marcas pertenecen a sus respectivos dueños.
			</p>
		</footer>
	);
}
