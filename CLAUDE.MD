## Commit Guidelines

### Commit Message Convention

- Follow the Conventional Commits specification.
- Use English for all commit messages.
- Generate commit messages based on the actual changes made.
- Keep commit messages clear, concise, and descriptive.
- Use the imperative mood (e.g., "add", "fix", "update").
- Avoid vague descriptions such as "changes" or "updates".

### Commit Format

<type>(<scope>): <description>

### Commit Types

- feat: A new feature.
- fix: A bug fix.
- refactor: A code change that neither fixes a bug nor adds a feature.
- docs: Documentation changes.
- test: Adding or updating tests.
- style: Code formatting and stylistic changes.
- perf: Performance improvements.
- build: Build system or dependency changes.
- ci: Continuous integration changes.
- chore: Maintenance tasks.
- revert: Revert a previous commit.

### Commit Rules

- Always analyze the changes before suggesting a commit message.
- Review the git diff and git status before proposing a commit.
- Always suggest a commit message before creating a commit.
- Wait for explicit user approval before executing git commit.
- Never include Anthropic, Claude, or AI-generated attribution.
- Never include Co-authored-by trailers or AI-generated signatures.
- Never include watermarks or promotional messages.
- Never commit unrelated changes.
- Never push commits without explicit user authorization.
- Keep each commit focused on a single logical change.
- Use a scope whenever it provides meaningful context.

### Commit Examples

- feat(health): add application health endpoint
- fix(controller): handle invalid request parameters
- refactor(service): simplify user validation logic
- docs(readme): update installation instructions
- test(health): add health endpoint unit tests
- chore(deps): update spring boot dependencies
- build(maven): configure compiler plugin
- perf(repository): optimize database queries

### Commit Workflow

1. Inspect the current changes.
2. Identify the purpose and scope of the changes.
3. Determine the appropriate Conventional Commit type.
4. Suggest a commit message to the user.
5. Wait for user approval.
6. Create the commit only after approval.