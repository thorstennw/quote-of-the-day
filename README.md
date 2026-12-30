# Quote of the Day

Keep the quotes that hold you to your goals, and meet one of them each time you visit.

- **Guests** see a random public quote and can ask for another.
- **Signed-in users** add, edit and delete their own quotes. The home page shows them a random one of their own, with their note on why it matters to them.
- **Quotes are private by default.** A quote shared as public reaches guests only after the site operator has approved it. The personal note is never shared.

## How it works

The site is a static Next.js export: plain files with no server code. The browser talks directly to an [AWS Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html) (Gen 3) backend, which provides sign-in and a Postgres database.

| Folder | Contents |
|---|---|
| `app/`, `components/` | Pages and interface |
| `lib/` | Backend client, quote queries, input validation |
| `migrations/` | Database schema, access rules and starter quotes |
| `tests/` | Unit tests and access tests |

Access rules live in the database, because the browser code is public. Row level security limits every user to their own quotes. Guests can't read the table at all: they call `random_public_quote`, which returns only approved quotes and leaves out the owner and the personal note.

## Run it locally

You need Node.js 24, Docker and the latest AWS CLI v2. No AWS account is needed.

```bash
npm install
aws amplifygen3 local run
```

Open the address it prints, usually http://localhost:3000.

```bash
npm test               # input validation
npm run test:backend   # access rules and password reset; needs the app running
npm run lint
npm run typecheck
```

`test:backend` creates test users in the local database and deletes them again. Emails sent by the local app, such as password reset links, appear at http://localhost:8025.

## Deploy

```bash
aws amplifygen3 deploy                    # preview
aws amplifygen3 deploy --env production
```

### Approve public quotes

List the quotes waiting for review, then approve one by its id:

```bash
aws amplifygen3 db query "select id, text, source, link from public.quotes where is_public and not approved" --env production
aws amplifygen3 db query "update public.quotes set approved = true where id = 123" --env production
```

Editing an approved quote sends it back to review.

### Host the site elsewhere

Set `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, run `npm run build`, and copy `out/` to any web server. Add that server's address to `trustedOrigins` under `backend.auth` in `amplify.jsonc` and deploy, so that the backend accepts its requests. Accounts and quotes stay on Amplify.

## Built with

The app was built with Claude Code and the `aws-amplify` skill from the AWS Agent Toolkit. The starter quotes are in the public domain and were checked against their Project Gutenberg texts.

## License

[MIT](LICENSE)
