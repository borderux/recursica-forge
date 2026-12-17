# Contributing

Thank you for your interest in contributing to recursica-forge!

## Getting Started

Please visit the [recursica-forge GitHub repository](https://github.com/borderux/recursica-forge) and follow the standard Git contribution guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Commit your changes (`git commit -m 'Add some amazing feature'`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

## Development Setup

- Start dev server: `npm run dev`
- Run tests: `npm test`
- Type-check: `npm run type-check`
- Lint and format: `npm run lint`, `npm run format`

A pre-commit hook, installed by `npm install`, runs ESLint and Prettier on the files you stage. Lint errors block the commit; formatting is fixed and re-staged for you. Pull request checks run `npm run lint` and `npm run format:check` on the whole codebase, so a commit that skipped the hook still fails there.

For more details, see the [README.md](./README.md).

## Changesets

This project uses [Changesets](https://github.com/changesets/changesets) to manage versioning and changelog generation. This section is the project's only statement of how to write them.

Every change that affects user-facing behaviour or the public API needs a changeset, committed with the change. Whoever makes the change writes it, whether a person or an AI agent.

1. Run `npm run changeset`.
2. Select the change type:
   - **patch**: bug fixes and minor corrections
   - **minor**: new features and additions (backwards compatible)
   - **major**: breaking changes
3. Describe the change in one or two sentences at most. Say what changed for the user, not how it was implemented.
4. Commit the generated file in `.changeset/` along with your changes.

The changeset goes into the next release's changelog. For the release process, see [RELEASE.md](./RELEASE.md).
