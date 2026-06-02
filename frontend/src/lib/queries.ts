import { useMutation } from "@tanstack/react-query";

export enum ALGORITHM {
	PLAIN = "PLAIN",
	OPAQUE = "OPAQUE",
	SHA256 = "SHA256",
	MD5 = "MD5",
	BCRYPT = "BCRYPT",
	ARGON2 = "ARGON2",
}

interface Credential {
	alg: ALGORITHM;
	password: string;
	username: string;
}

export interface AuthResult {
	authenticated: boolean;
	took: number;
	user: User;
}

export interface User {
	username: string;
	password: string;
	salt: string;
	algorithm: ALGORITHM;
}

const fetchSignUp = async (credentials: Credential): Promise<User> => {
	const response = await fetch(`${import.meta.env.VITE_BACKEND}/sign-up`, {
		method: "POST",
		body: JSON.stringify(credentials),
		headers: {
			"Content-Type": "application/json",
		},
	});

	const data = await response.json();
	return await data;
};

const fetchSignIn = async (credentials: Credential): Promise<AuthResult> => {
	const response = await fetch(`${import.meta.env.VITE_BACKEND}/sign-in`, {
		method: "POST",
		body: JSON.stringify(credentials),
		headers: {
			"Content-Type": "application/json",
		},
	});

	const data = await response.json();
	return await data;
};

export const useSignIn = (onSuccess: (data: AuthResult | undefined) => void) => {
	const { data, mutate } = useMutation({
		mutationFn: fetchSignIn,
		onSuccess: onSuccess
	});

	return { data, mutate };
};

export const useSignUp = (onSuccess: (data: User | undefined) => void) => {
	const { data, mutate } = useMutation({
		mutationFn: fetchSignUp,
		onSuccess: onSuccess
	});

	return { data, mutate };
};
