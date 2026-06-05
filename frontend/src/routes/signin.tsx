import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSignIn, type AuthResult } from "../lib/queries";
import { useState } from "react";
import { ALGORITHM } from "../lib/queries";
import { useAuth } from "../lib/auth";

export const Route = createFileRoute("/signin")({
	component: SignIn,
});

function SignIn() {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [algorithm, setAlgorithm] = useState<ALGORITHM>(ALGORITHM.PLAIN);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const onSignInSuccess = (data: AuthResult | undefined ) => {
			if (data?.authenticated) {
				// Login user and redirect to home or dashboard on successful signin
				login(data.user);
				throw redirect({ to: "/" });
			} else {
				setError("Invalid username or password");
			}
	}

	const { mutate: signIn } = useSignIn(onSignInSuccess);
	const { login } = useAuth();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError(null);

		try {
			signIn({
				username,
				password,
				alg: algorithm,
			});

		} catch (err) {
			setError("An error occurred during sign in");
			console.error(err);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
			<div className="max-w-md w-full space-y-8">
				<div>
					<h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 font-mono">
						Sign in to your account
					</h2>
				</div>
				{error && (
					<div
						className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative"
						role="alert"
					>
						<span className="block sm:inline">{error}</span>
					</div>
				)}
				<form className="mt-8 space-y-6" onSubmit={handleSubmit}>
					<input type="hidden" name="remember" value="true" />
					<div className="rounded-md shadow-sm space-y-4">
						<div>
							<label htmlFor="username" className="sr-only">
								Username
							</label>
							<input
								id="username"
								name="username"
								type="text"
								autoComplete="username"
								required
								className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
								placeholder="Username"
								value={username}
								onChange={(e) => setUsername(e.target.value)}
							/>
						</div>
						<div>
							<label htmlFor="password" className="sr-only">
								Password
							</label>
							<input
								id="password"
								name="password"
								type="password"
								autoComplete="current-password"
								required
								className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
								placeholder="Password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</div>
						<div>
							<label htmlFor="algorithm" className="sr-only">
								Algorithm
							</label>
							<select
								id="algorithm"
								name="algorithm"
								className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
								value={algorithm}
								onChange={(e) => setAlgorithm(e.target.value as ALGORITHM)}
							>
								<option value={ALGORITHM.PLAIN}>PLAIN</option>
								<option value={ALGORITHM.OPAQUE}>OPAQUE</option>
								<option value={ALGORITHM.SHA256}>SHA256</option>
								<option value={ALGORITHM.MD5}>MD5</option>
								<option value={ALGORITHM.BCRYPT}>BCRYPT</option>
								<option value={ALGORITHM.ARGON2}>ARGON2</option>
							</select>
						</div>
					</div>

					<div>
						<button
							type="submit"
							disabled={isLoading}
							className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{isLoading ? "Signing in..." : "Sign in"}
						</button>
					</div>
				</form>
				<div className="text-center text-sm text-gray-600">
					<span>Don't have an account? </span>
					<a
						href="/signup"
						className="font-medium text-indigo-600 hover:text-indigo-500"
					>
						Sign up
					</a>
				</div>
			</div>
		</div>
	);
}
