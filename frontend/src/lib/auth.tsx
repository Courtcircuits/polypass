import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User } from './queries';

interface AuthContextType {
	isAuthenticated: boolean;
	user: User | null;
	login: (user: User) => void;
	logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [isAuthenticated, setIsAuthenticated] = useState(false);
	const [user, setUser] = useState<User | null>(null);

	useEffect(() => {
		// Check for existing auth state in localStorage
		const storedAuth = localStorage.getItem('isAuthenticated');
		const storedUser = localStorage.getItem('user');

		if (storedAuth === 'true' && storedUser) {
			setIsAuthenticated(true);
			setUser(JSON.parse(storedUser));
		}
	}, []);

	const login = (user: User) => {
			console.log(user);
		setIsAuthenticated(true);
		setUser(user);
		localStorage.setItem('isAuthenticated', 'true');
		localStorage.setItem('user', JSON.stringify(user));
	};

	const logout = () => {
		setIsAuthenticated(false);
		setUser(null);
		localStorage.removeItem('isAuthenticated');
		localStorage.removeItem('username');
	};

	return (
		<AuthContext.Provider value={{ isAuthenticated, user, login, logout }
		}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
}
