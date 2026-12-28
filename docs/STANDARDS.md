# Coding standards

## Readable code

- Name things carefully, so the code is expressive and easy to read.
- Keep functions and methods short, each with one purpose.
- Write code clear enough that it needs only short comments.
- Delete unused code.

## Design

- Use clean abstractions with a clear separation of concerns.
- Use a design pattern when it is needed for future expansion and flexibility.
- Don't add complexity for very unlikely edge cases, unless they could lose data or open a security hole.
- Follow the patterns already in the code before adding a new one.
- Keep each business rule in one place. Where the backend and frontend both need it, test both against `shared/rule-cases.json`.

## Safety

- Check for safety gaps while writing code.
- Never hide an error. Handle it or show the user what went wrong.
- Never commit secrets or real personal data.

## Tests

- Avoid brittle tests that are tied to implementation details.
