# YuktiOne project instructions

## Project direction

- Build YuktiOne as a responsive website first. Plan native mobile apps after the web workflow has been validated.
- Use the supplied requirements PDF, when available, as the product scope and [the implementation plan](YuktiOne_Implementation_Plan.md) for build order, dependencies, and acceptance checks. The supplied PDF is kept outside the public repository. Use the earlier [product and UX blueprint](YuktiOne_Employee_Experience_Product_UX_Blueprint.md) as a reference for existing screens.
- Keep the first draft focused on one school and a workflow from attendance import through correction, approval, and payable-days review. Develop locally with fictional data. Deliver school-owned installations using the [customer-hosted setup](deploy/customer/README.md). Keep school data in its own installation and treat off-campus access as a separate decision.
- Read [PRODUCT.md](PRODUCT.md) before changing user-facing workflows.

## Skills and framework guidance

- Read [Impeccable](tools/skills/impeccable/SKILL.md) for new web screens, redesigns, design critique, and usability or visual QA. The skill directory is `tools/skills/impeccable`. Run the version-matched engine with `npx impeccable@4.13.16` if the skill launcher needs a separate binary. Use the project context in `PRODUCT.md`.
- Read the [Playwright CLI skill](tools/skills/playwright-cli/SKILL.md) for browser validation. Run the project-installed CLI with `npm exec -- playwright-cli`. Use the available browser automation tool if the CLI cannot launch a browser in the current environment. Keep screenshots and browser state in an ignored Playwright work directory.
- Before changing Next.js routes, layouts, server actions, or data loading, read the relevant docs in `node_modules/next/dist/docs/`. Use the version installed in this project.
- Run `npm.cmd run typecheck` and `npm.cmd run build` after app changes on Windows. For a user-facing change, also exercise the actual localhost workflow.

## UX acceptance

- Make it clear which school and role the person is using, what they can see, and what action they can take on that screen. Use the school's terms, such as **My team**, **Staff attendance**, and **Correction requests**.
- Give each role a useful landing screen as its features become available. HR should be able to start an available operation. An employee should know where to review attendance. A manager should know where to act on the team's requests.
- Use a consistent navigation and type hierarchy. Make forms, tables, feedback, and empty states readable at desktop and phone widths. Include keyboard-visible focus, labelled inputs, and text for important statuses.
- Use familiar names and concrete status messages from the sample school. Expose only actions that work in the current build. For unavailable workflows, explain the current scope only where people need that context.
- For browser QA, sign in using the relevant demo roles and check both a permitted action and a denied access path. Cover wrong-school access when changing scoped queries or permissions.

## Data and payroll boundaries

- Enforce school, role, and staff scope on the server for reads, mutations, and exports. Preserve manager assignments and employee ownership checks.
- Use the fixtures under `fixtures/school-demo/` to verify the attendance workflow. Re-importing the same source should preserve the approved correction. The seeded example changes from 38 to 39 payable days after Ananya's correction.
- Keep database configuration and demo credentials in `.env.local`. Use fictional data for local screenshots and demonstrations.
- Payroll review and bank-confirmed payments are separate states. An authorised person releases real salary payments in the bank portal.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
