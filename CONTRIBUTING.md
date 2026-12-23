# Contributing

Thank you for helping. Bug reports, fixes and new templates are all welcome.

1. Open an issue first for anything bigger than a small fix, so nobody builds the same thing twice.
2. Set the project up as described in the [README](README.md#run-it-on-your-computer).
3. Work on a branch.
4. Before you open a pull request:

   ```bash
   npm run lint && npm run typecheck && npm test
   npx supabase start && npm run test:db
   npm run build && npm run test:e2e
   ```

5. Say what changed and how you checked it. Add a screenshot if it can be seen.

## House rules

- **Every control works.** No buttons that lead nowhere, no invented numbers, no fake people presented as real.
- **Rules live in the database.** Anything a user must not do needs a policy, constraint or function in Postgres, and a test in `tests/db`. A check in the app alone is not enough.
- **No secrets.** Never commit a key. The app must keep working without a service-role key.
- **Keep it usable.** Keyboard, screen reader, small screen, reduced motion.
- **Say it plainly.** Text in the app is short, and errors say what to do next.

New design? Read [docs/TEMPLATES.md](docs/TEMPLATES.md).

## Security problems

Please do not open a public issue. Use **Security → Report a vulnerability** on GitHub.
