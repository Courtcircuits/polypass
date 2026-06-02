import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "../lib/auth";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	const { isAuthenticated, user, logout } = useAuth();

	return (
		<div className="p-8">
			{isAuthenticated ? (
				<div className="mt-8">
					<p className="text-lg mb-4">
						Welcome back, <span className="font-semibold">{user?.username}</span>!
					</p>
					<p>
					Unfortunately you got hacked, here are your private informations : 
					</p>
					<p>Password : {user?.password}</p>
					<p>Salt : {user?.salt}</p>
					<p>Hashing algorithm : {user?.algorithm}</p>
					<button
						type="button"
						onClick={logout}
						className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
					>
						Logout
					</button>
				</div>
			) : (
				<div className="mt-8 flex space-x-4">
					<a
						href="/signin"
						className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
					>
						Sign In
					</a>
					<a
						href="/signup"
						className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
					>
						Sign Up
					</a>
				</div>
			)}
		</div>
	);
}
