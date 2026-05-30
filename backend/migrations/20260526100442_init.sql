-- Add migration script here

CREATE TABLE IF NOT EXISTS users(
		user_id	UUID PRIMARY KEY,
		username VARCHAR(400) NOT NULL,
		password TEXT NOT NULL,
		algorithm TEXT NOT NULL,
		salt TEXT NOT NULL
);

ALTER TABLE users ADD CONSTRAINT unique_username_users UNIQUE (username, algorithm);
