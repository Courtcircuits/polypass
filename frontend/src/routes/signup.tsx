import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSignUp, type User } from "../lib/queries";
import { useState } from "react";
import { ALGORITHM } from "../lib/queries";
import { useAuth } from "../lib/auth";

export const Route = createFileRoute("/signup")({
	component: SignUp,
});

function SignUp() {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [algorithm, setAlgorithm] = useState<ALGORITHM>(ALGORITHM.PLAIN);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const onSignUpSuccess = (data: User | undefined) => {
		if (data) {
			setSuccess("Account created successfully!");
			login(data);
		}
	}

	const { mutate: signUp } = useSignUp(onSignUpSuccess);
	const { login } = useAuth();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError(null);
		setSuccess(null);

		try {
			signUp({
				username,
				password,
				alg: algorithm,
			});


			// Redirect to home page after successful signup
			setTimeout(() => {
				throw redirect({ to: "/" });
			}, 2000);
		} catch (err) {
			setError("An error occurred during sign up");
			console.error(err);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
			<div className="max-w-md w-full space-y-8">
				<div>
					<h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
						Create a new account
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
				{success && (
					<div
						className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative"
						role="alert"
					>
						<span className="block sm:inline">{success}</span>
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
								autoComplete="new-password"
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
							{isLoading ? "Signing up..." : "Sign up"}
						</button>
					</div>
				</form>
				<div className="text-center text-sm text-gray-600">
					<span>Already have an account? </span>
					<a
						href="/signin"
						className="font-medium text-indigo-600 hover:text-indigo-500"
					>
						Sign in
					</a>
				</div>
			</div>
		</div>
	);
}
