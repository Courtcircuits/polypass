import { useAuth } from "../lib/auth";
import { Link } from "@tanstack/react-router";

export default function Navbar() {
	const { isAuthenticated, user, logout } = useAuth();

	return (
		<nav className="bg-background shadow-sm">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between h-16">
					<div className="flex">
						<div className="flex-shrink-0 flex items-center">
							<Link to="/" className="text-xl font-bold bg-accent text-background font-mono">
								POLYPASS
							</Link>
						</div>
					</div>
					<div className="flex items-center space-x-6">
						<div className="flex items-center">
							<Link
								to="/leaks"
								className="text-sm font-medium text-gray-700 hover:text-gray-900"
							>
								/leaks
							</Link>
						</div>
						{isAuthenticated ? (
							<div className="flex items-center space-x-4">
								<span className="text-sm text-gray-700">
									Welcome, <span className="font-medium">{user?.username}</span>
								</span>
								<button
									type="button"
									onClick={logout}
									className="inline-flex items-center border text-sm font-medium text-red-400 border-red-400 bg-transparent hover:border-red hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
								>
									Logout
								</button>
							</div>
						) : (
							<div className="flex gap-3">
								<Link
									to="/signin"
								>
									/sign-in
								</Link>
								<Link
									to="/signup"
								>
									/sign-up
								</Link>
							</div>
						)}
					</div>
				</div>
			</div>
		</nav>
	);
}
