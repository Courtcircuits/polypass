import { useAuth } from "../lib/auth";

export default function Navbar() {
	const { isAuthenticated, user, logout } = useAuth();

	return (
		<nav className="bg-white shadow-sm">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between h-16">
					<div className="flex">
						<div className="flex-shrink-0 flex items-center">
							<a href="/" className="text-xl font-bold text-indigo-600">
								PolyPass
							</a>
						</div>
					</div>
					<div className="flex items-center">
						{isAuthenticated ? (
							<div className="flex items-center space-x-4">
								<span className="text-sm text-gray-700">
									Welcome, <span className="font-medium">{user?.username}</span>
								</span>
								<button
									type="button"
									onClick={logout}
									className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
								>
									Logout
								</button>
							</div>
						) : (
							<div className="flex space-x-2">
								<a
									href="/signin"
									className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-600 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
								>
									Sign In
								</a>
								<a
									href="/signup"
									className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
								>
									Sign Up
								</a>
							</div>
						)}
					</div>
				</div>
			</div>
		</nav>
	);
}
