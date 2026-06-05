import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ALGORITHM, type User } from "../lib/queries";

interface UsersResponse {
	users: User[];
	total: number;
	page: number;
	per_page: number;
}

// Utility to parse PHC strings for ARGON2 and BCRYPT
function parsePhcString(phcString: string): Record<string, string> | null {
	try {
		if (!phcString || typeof phcString !== 'string') {
			return null;
		}

		// Check if it's a BCRYPT string
		if (phcString.startsWith('$2') && phcString.includes('$')) {
			const parts = phcString.split('$');
			if (parts.length >= 4) {
				return {
					algorithm: parts[1] || 'unknown',
					cost: parts[2] || 'unknown',
					salt: parts[3] || 'unknown',
					hash: parts[4] || 'unknown'
				};
			}
		}

		// Check if it's an ARGON2 string
		if (phcString.startsWith('$argon2')) {
			const parts = phcString.split('$');
			if (parts.length >= 6) {
				const parameters: Record<string, string> = {};
				
				// Parse parameters (parts[2] contains key=value pairs)
				if (parts[2]) {
					const paramPairs = parts[2].split(',');
					paramPairs.forEach(pair => {
						const [key, value] = pair.split('=');
						if (key && value) {
							parameters[key] = value;
						}
					});
				}

				return {
					algorithm: parts[1] || 'argon2',
					version: parts[0].replace('$argon2', '') || 'unknown',
					memoryCost: parameters['m'] || 'unknown',
					timeCost: parameters['t'] || 'unknown',
					parallelism: parameters['p'] || 'unknown',
					salt: parts[3] || 'unknown',
					hash: parts[4] || 'unknown'
				};
			}
		}

		return null;
	} catch (error) {
		console.error('Error parsing PHC string:', error);
		return null;
	}
}

export const Route = createFileRoute("/leaks")({
	component: Leaks,
});

const fetchUsers = async (page: number, perPage: number, alg?: ALGORITHM): Promise<UsersResponse> => {
	console.log(import.meta.env.VITE_BACKEND)
	let url = `${import.meta.env.VITE_BACKEND}/users?page=${page}&per_page=${perPage}`;
	if (alg) {
		url += `&algorithm=${alg}`;
	}

	const response = await fetch(url, {
		method: "GET",
		headers: {
			"Content-Type": "application/json"
		}
	});
	if (!response.ok) {
		throw new Error("Failed to fetch users");
	}

	const data = await response.json();
	return {
		users: data,
		total: response.headers.get("X-Total-Count") ? parseInt(response.headers.get("X-Total-Count") || "0") : data.length,
		page,
		per_page: perPage,
	};
};

function Leaks() {
	const [page, setPage] = useState(1);
	const [perPage, setPerPage] = useState(10);
	const [algorithmFilter, setAlgorithmFilter] = useState<ALGORITHM | "">("");
	const [selectedUser, setSelectedUser] = useState<User | null>(null);
	const [isPanelOpen, setIsPanelOpen] = useState(false);

	const { data, isLoading, error } = useQuery({
		queryKey: ["users", page, perPage, algorithmFilter],
		queryFn: () => fetchUsers(page, perPage, algorithmFilter || undefined),
	});

	const totalPages = data ? Math.ceil(data.total / perPage) : 0;

	const handlePrevious = () => {
		if (page > 1) setPage(page - 1);
	};

	const handleNext = () => {
		if (page < totalPages) setPage(page + 1);
	};

	const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
		setPerPage(Number(e.target.value));
		setPage(1);
	};

	const handleAlgorithmChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
		setAlgorithmFilter(e.target.value as ALGORITHM || "");
		setPage(1);
	};

	const handleRowClick = (user: User) => {
		setSelectedUser(user);
		setIsPanelOpen(true);
	};

	const closePanel = () => {
		setIsPanelOpen(false);
		setSelectedUser(null);
	};

	if (isLoading) {
		return (
			<div className="p-8">
				<p>Loading leaked data...</p>
			</div>
		);
	}

	if (error) {
		return (
			<div className="p-8">
				<p className="text-red-500">Error loading leaked data: {error.message}</p>
			</div>
		);
	}

	return (
		<div className="p-8">
			<h1 className="text-2xl font-bold mb-6">Leaked User Database</h1>

			<div className="mb-4 flex space-x-4">
				<div>
					<label htmlFor="perPage" className="mr-2">Rows per page:</label>
					<select
						id="perPage"
						value={perPage}
						onChange={handlePerPageChange}
						className="border rounded px-2 py-1"
					>
						<option value={5}>5</option>
						<option value={10}>10</option>
						<option value={20}>20</option>
						<option value={50}>50</option>
					</select>
				</div>

				<div>
					<label htmlFor="algorithm" className="mr-2">Filter by algorithm:</label>
					<select
						id="algorithm"
						value={algorithmFilter}
						onChange={handleAlgorithmChange}
						className="border rounded px-2 py-1"
					>
						<option value="">All</option>
						<option value={ALGORITHM.PLAIN}>PLAIN</option>
						<option value={ALGORITHM.OPAQUE}>OPAQUE</option>
						<option value={ALGORITHM.SHA256}>SHA256</option>
						<option value={ALGORITHM.MD5}>MD5</option>
						<option value={ALGORITHM.BCRYPT}>BCRYPT</option>
						<option value={ALGORITHM.ARGON2}>ARGON2</option>
					</select>
				</div>
			</div>

			<div className="overflow-x-auto">
				<table className="min-w-full bg-background border">
					<thead>
						<tr>
							<th className="py-2 px-4 border-b text-left">Username</th>
							<th className="py-2 px-4 border-b text-left">Password</th>
							<th className="py-2 px-4 border-b text-left">Salt</th>
							<th className="py-2 px-4 border-b text-left">Algorithm</th>
						</tr>
					</thead>
					<tbody>
						{data?.users && data.users.length > 0 ? (
							data.users.map((user, index) => (
								<tr key={index} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleRowClick(user)}>
									<td className="py-2 px-4 border-b">{user.username}</td>
									<td className="py-2 px-4 border-b font-mono text-sm break-all max-w-xs">{user.password}</td>
									<td className="py-2 px-4 border-b">{user.salt}</td>
									<td className="py-2 px-4 border-b">{user.algorithm}</td>
								</tr>
							))
						) : (
							<tr>
								<td colSpan={4} className="py-4 px-4 border-b text-center">
									No leaked data found
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>

			{data && data.total > 0 && (
				<div className="mt-4 flex justify-between items-center">
					<div>
						Showing {data.users.length} of {data.total} leaked records
					</div>
					<div className="flex space-x-2">
						<button
							onClick={handlePrevious}
							disabled={page === 1}
							className={`px-4 py-2 border rounded ${page === 1 ? "bg-gray-200 cursor-not-allowed" : "bg-white hover:bg-gray-100"}`}
						>
							Previous
						</button>
						<span className="px-4 py-2">
							Page {page} of {totalPages}
						</span>
						<button
							onClick={handleNext}
							disabled={page === totalPages}
							className={`px-4 py-2 border rounded ${page === totalPages ? "bg-gray-200 cursor-not-allowed" : "bg-white hover:bg-gray-100"}`}
						>
							Next
						</button>
					</div>
				</div>
			)}

			{/* Side Panel for User Details */}
			{isPanelOpen && selectedUser && (
				<div className="fixed inset-0 z-40" onClick={closePanel}></div>
			)}

			<div className={`fixed right-0 top-0 h-full w-96 bg-white shadow-xl transform ${isPanelOpen ? 'translate-x-0' : 'translate-x-full'} transition-transform duration-300 ease-in-out z-50`}>
				<div className="p-6 h-full overflow-y-auto">
					<div className="flex justify-between items-center mb-4">
						<h2 className="text-xl font-bold">User Details</h2>
						<button onClick={closePanel} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
					</div>

					<div className="space-y-4">
						<div>
							<h3 className="font-semibold text-gray-700">Username</h3>
							<p className="mt-1 p-2 bg-gray-50 rounded">{selectedUser?.username}</p>
						</div>

						<div>
							<h3 className="font-semibold text-gray-700">Algorithm</h3>
							<p className="mt-1 p-2 bg-gray-50 rounded">{selectedUser?.algorithm}</p>
						</div>

						<div>
							<h3 className="font-semibold text-gray-700">Password</h3>
							<p className="mt-1 p-2 bg-gray-50 rounded font-mono text-sm break-all">{selectedUser?.password}</p>
						</div>

						<div>
							<h3 className="font-semibold text-gray-700">Salt</h3>
							<p className="mt-1 p-2 bg-gray-50 rounded">{selectedUser?.salt || 'N/A'}</p>
						</div>

						{/* PHC String Analysis for ARGON2 and BCRYPT */}
						{selectedUser && (selectedUser.algorithm === ALGORITHM.ARGON2 || selectedUser.algorithm === ALGORITHM.BCRYPT) && (
							<div>
								<h3 className="font-semibold text-gray-700">PHC String Analysis</h3>
								<div className="mt-2 p-3 bg-blue-50 rounded border border-blue-200">
									{(() => {
										const phcData = parsePhcString(selectedUser.password);
										if (!phcData) {
											return <p className="text-gray-600">Could not parse PHC string</p>;
										}

										return (
											<div className="space-y-2 text-sm">
												{Object.entries(phcData).map(([key, value]) => (
													<div key={key} className="flex justify-between">
														<span className="font-medium text-gray-700 capitalize">{key}:</span>
														<span className="font-mono bg-gray-100 px-2 py-1 rounded">{value}</span>
													</div>
												))}
											</div>
										);
									})()}
								</div>
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
