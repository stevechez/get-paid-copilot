import Link from 'next/link';
import {
	ArrowRight,
	CheckCircle2,
	FileSearch,
	Search,
	ShieldCheck,
	Sparkles,
} from 'lucide-react';

const findings = [
	'Duplicate payments',
	'Rate discrepancies',
	'Missed credits',
	'Billing errors',
	'Contract mismatches',
	'Other financial leakage',
];

export default function MarketingPage() {
	return (
		<main className="min-h-screen bg-background text-foreground">
			{/* Navigation */}
			<header className="border-b">
				<div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
					<div className="flex items-center gap-2 font-semibold">
						<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
							<Search className="h-4 w-4" />
						</div>
						Get Paid Copilot
					</div>

					<Link
						href="/dashboard"
						className="text-sm font-medium hover:underline"
					>
						See the Demo →
					</Link>
				</div>
			</header>

			{/* Hero */}
			<section className="px-6 py-24 sm:py-32">
				<div className="mx-auto max-w-4xl text-center">
					<div className="mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm text-muted-foreground">
						<Sparkles className="h-4 w-4" />
						AI-powered financial investigation
					</div>

					<h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
						Find the money your financial systems missed.
					</h1>

					<p className="mx-auto mt-8 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
						Get Paid Copilot investigates invoices and financial transactions
						for duplicate payments, billing discrepancies, missed credits, and
						other sources of financial leakage.
					</p>

					<div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
						<Link
							href="/dashboard"
							className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
						>
							See the Demo
							<ArrowRight className="h-4 w-4" />
						</Link>

						<a
							href="#how-it-works"
							className="rounded-lg border px-6 py-3 font-medium transition-colors hover:bg-muted"
						>
							How It Works
						</a>
					</div>
				</div>
			</section>

			{/* Problem */}
			<section className="border-y bg-muted/30 px-6 py-20">
				<div className="mx-auto max-w-5xl">
					<div className="max-w-2xl">
						<p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
							The problem
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
							Your accounting system records what happened.
							<br />
							It doesn&apos;t always tell you what was wrong.
						</h2>

						<p className="mt-6 text-lg leading-8 text-muted-foreground">
							Small discrepancies can hide inside thousands of transactions.
							Someone has to investigate them, connect the evidence, and
							determine whether money is actually recoverable.
						</p>
					</div>
				</div>
			</section>

			{/* What it finds */}
			<section className="px-6 py-20">
				<div className="mx-auto max-w-5xl">
					<div className="text-center">
						<p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
							What Copilot looks for
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
							Investigate the transactions worth investigating.
						</h2>
					</div>

					<div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{findings.map(finding => (
							<div
								key={finding}
								className="flex items-center gap-3 rounded-xl border p-5"
							>
								<CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
								<span className="font-medium">{finding}</span>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* How it works */}
			<section id="how-it-works" className="border-y bg-muted/30 px-6 py-20">
				<div className="mx-auto max-w-5xl">
					<div className="text-center">
						<p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
							How it works
						</p>

						<h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
							From transaction to recovery action.
						</h2>
					</div>

					<div className="mt-12 grid gap-8 md:grid-cols-3">
						<Step
							number="01"
							icon={<FileSearch className="h-5 w-5" />}
							title="Investigate"
							description="Copilot examines transaction data and looks for inconsistencies and potential leakage."
						/>

						<Step
							number="02"
							icon={<ShieldCheck className="h-5 w-5" />}
							title="Understand"
							description="Each finding is backed by evidence, dollar impact, confidence, and a recommended next step."
						/>

						<Step
							number="03"
							icon={<ArrowRight className="h-5 w-5" />}
							title="Act"
							description="Turn a validated finding into a professional recovery request instead of starting from scratch."
						/>
					</div>
				</div>
			</section>

			{/* Product principle */}
			<section className="px-6 py-24">
				<div className="mx-auto max-w-3xl text-center">
					<blockquote className="text-3xl font-semibold tracking-tight sm:text-4xl">
						&ldquo;Don&apos;t change your financial systems.
						<br />
						Investigate what they missed.&rdquo;
					</blockquote>

					<p className="mt-6 text-muted-foreground">
						Get Paid Copilot is designed to work with the financial data you
						already have — not replace the systems your business already uses.
					</p>
				</div>
			</section>

			{/* CTA */}
			<section className="border-t px-6 py-24">
				<div className="mx-auto max-w-3xl text-center">
					<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
						See what an investigation looks like.
					</h2>

					<p className="mt-4 text-lg text-muted-foreground">
						Explore the working Demo v1 with a set of synthetic invoices and
						follow a finding all the way through to a recovery draft.
					</p>

					<Link
						href="/dashboard"
						className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
					>
						Open the Demo
						<ArrowRight className="h-4 w-4" />
					</Link>
				</div>
			</section>

			{/* Footer */}
			<footer className="border-t px-6 py-8">
				<div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
					<span>© 2026 Get Paid Copilot</span>
					<span>Find the money your systems missed.</span>
				</div>
			</footer>
		</main>
	);
}

function Step({
	number,
	icon,
	title,
	description,
}: {
	number: string;
	icon: React.ReactNode;
	title: string;
	description: string;
}) {
	return (
		<div className="rounded-2xl border bg-background p-6">
			<div className="flex items-center justify-between">
				<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
					{icon}
				</div>

				<span className="text-sm font-medium text-muted-foreground">
					{number}
				</span>
			</div>

			<h3 className="mt-6 text-xl font-semibold">{title}</h3>

			<p className="mt-3 leading-7 text-muted-foreground">{description}</p>
		</div>
	);
}
