import { useMutation } from "@tanstack/react-query";
import { opaqueLogin, opaqueRegister } from "./opaque";

export enum ALGORITHM {
	PLAIN = "PLAIN",
	OPAQUE = "OPAQUE",
	SHA256 = "SHA256",
	MD5 = "MD5",
	BCRYPT = "BCRYPT",
	ARGON2 = "ARGON2",
}

export interface Credential {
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
	console.log(credentials.alg);
	if (credentials.alg == ALGORITHM.OPAQUE) {
		const data = await opaqueRegister(credentials)
		console.log(data)
		return data;
	} else {
		const response = await fetch(`${import.meta.env.VITE_BACKEND}/sign-up`, {
			method: "POST",
			body: JSON.stringify(credentials),
			headers: {
				"Content-Type": "application/json",
			},
		});

		const data = await response.json();
		return await data;
	}
};

const fetchSignIn = async (credentials: Credential): Promise<AuthResult> => {
	if (credentials.alg == ALGORITHM.OPAQUE) {
		const data = await opaqueLogin(credentials);
		console.log(data)
		return {
			authenticated: data,
			took: 0,
			user: {
				username: credentials.username,
				password: "",
				salt: "",
				algorithm: ALGORITHM.OPAQUE
			}
		};
	}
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
		mutationKey: ["signUp"],
		mutationFn: fetchSignUp,
		onSuccess: onSuccess
	});

	return { data, mutate };
};

// export const useOpaqueSignUp = (onSuccess: (data: User | undefined) => void) => {
// 	const { data, mutate } = useMutation({
// 		mutationFn: opaqueRegister,
// 		onSuccess: onSuccess
// 	});
//
// 	return { data, mutate }
// }
