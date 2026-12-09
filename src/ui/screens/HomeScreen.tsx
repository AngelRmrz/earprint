import { useState, type FormEvent } from 'react';
import type { TopPeriod } from '../../sources/types';
import { Button } from '../components/Button';
import { PeriodPicker } from '../components/PeriodPicker';
import {
	DEFAULT_PERIOD,
	isValidUsername,
	type RecapParams,
} from '../recapParams';

interface HomeScreenProps {
	onSubmit: (params: RecapParams) => void;
}

export function HomeScreen({ onSubmit }: HomeScreenProps) {
	const [user, setUser] = useState('');
	const [period, setPeriod] = useState<TopPeriod>(DEFAULT_PERIOD);
	const [touched, setTouched] = useState(false);

	const trimmed = user.trim();
	const valid = isValidUsername(trimmed);
	const showError = touched && trimmed.length > 0 && !valid;

	const submit = (event: FormEvent) => {
		event.preventDefault();
		setTouched(true);
		if (valid) onSubmit({ user: trimmed, period });
	};

	return (
		<main className="mx-auto flex min-h-[80svh] max-w-xl flex-col justify-center px-6 py-16 text-center">
			<h1 className="bg-chrome bg-clip-text font-display text-6xl font-semibold tracking-tight text-transparent sm:text-7xl">
				earprint
			</h1>
			<p className="mt-3 text-lg text-lilac">
				Your listening <span className="text-bubblegum">fingerprint</span>, any
				time of the year.
			</p>

			<form onSubmit={submit} className="mt-10 space-y-6" noValidate>
				<div className="text-left">
					<label
						htmlFor="lastfm-user"
						className="mb-2 block text-sm font-medium text-lilac"
					>
						Last.fm username
					</label>
					<input
						id="lastfm-user"
						name="user"
						value={user}
						onChange={(e) => setUser(e.target.value)}
						onBlur={() => setTouched(true)}
						autoComplete="username"
						autoCapitalize="none"
						spellCheck={false}
						placeholder="your-username"
						aria-invalid={showError}
						aria-describedby="lastfm-user-help"
						className="w-full rounded-bubble border border-lilac-muted bg-grape-raised px-5 py-3 text-milk placeholder:text-lilac-muted/70 focus:border-cyber"
					/>
					<p
						id="lastfm-user-help"
						className={`mt-2 text-sm ${showError ? 'text-bubblegum' : 'text-lilac-muted'}`}
					>
						{showError
							? 'Usernames use 2 to 32 letters, numbers, "-" or "_".'
							: 'Public data only. No password needed.'}
					</p>
				</div>

				<PeriodPicker value={period} onChange={setPeriod} />

				<Button type="submit" disabled={!valid} className="w-full text-lg">
					Make my earprint
				</Button>
			</form>

			<p className="mt-8 text-sm text-lilac-muted">
				No Last.fm account? Create one and connect Spotify (or a player that
				scrobbles) from your Last.fm settings. It only records what you play
				after connecting.
			</p>
		</main>
	);
}
