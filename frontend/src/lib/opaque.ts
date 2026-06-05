import * as opaque from "@serenity-kit/opaque";
import type { Credential, User } from "./queries";

export async function opaqueRegister(credentials: Credential): Promise<User> {
	const { password, username } = credentials;
	const { clientRegistrationState, registrationRequest } = opaque.client.startRegistration({ password });

	const payloadStart = JSON.stringify(
		{
			username,
			blinded_credentials: registrationRequest
		}
	)

	const resStart = await fetch(`${import.meta.env.VITE_BACKEND}/opaque/sign-up/start`, {
		method: "POST",
		body: payloadStart,
		headers: {
			"Content-Type": "application/json"
		}
	});

	const dataStart = await resStart.json();
	console.log(dataStart)

	const { registrationRecord } = opaque.client.finishRegistration({
		clientRegistrationState,
		registrationResponse: dataStart.registration_record,
		password
	});

	console.log(registrationRecord)

	const payloadFinish = JSON.stringify({
		username,
		registration_record: registrationRecord
	});

	console.log("payloadFinish", payloadFinish)

	const resFinish = await fetch(`${import.meta.env.VITE_BACKEND}/opaque/sign-up/finish`, {
		method: "POST",
		body: payloadFinish,
		headers: {
			"Content-Type": "application/json"
		}
	});

	const data = await resFinish.json()
	console.log("data", data)

	return await data;
}

export async function opaqueLogin(credentials: Credential): Promise<boolean> {
	const { clientLoginState, startLoginRequest } = opaque.client.startLogin({
		password: credentials.password
	});


	const payloadStart = JSON.stringify({
		username: credentials.username,
		start_login_request: startLoginRequest
	});

	const loginRes = await fetch(`${import.meta.env.VITE_BACKEND}/opaque/sign-in/start`, {
		method: "POST",
		body: payloadStart,
		headers: {
			"Content-Type": "application/json"
		}
	});

	const data = await loginRes.json();
	console.log(data)

	const loginResult = opaque.client.finishLogin({
		clientLoginState,
		loginResponse: data.serverLoginState,
		password: credentials.password
	});

	console.log("hey")
	console.log("loginResult", loginResult);

	if (!loginResult) {
		return false;
	}

	const { sessionKey, finishLoginRequest } = loginResult;
	const payloadFinish = JSON.stringify(
		{
			username: credentials.username,
			finish_login_request: finishLoginRequest
		}
	)
	console.log(sessionKey)
	const res = await fetch(`${import.meta.env.VITE_BACKEND}/opaque/sign-in/finish`, {
		method: "POST",
		body: payloadFinish,
		headers: {
			"Content-Type": "application/json"
		}
	})
	return res.ok;

}
