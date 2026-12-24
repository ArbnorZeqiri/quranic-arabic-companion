# Accounts (planned)

How signing in will work, and why. Nothing of this is built yet. The steps are in the [roadmap](ROADMAP.md).

An account is optional. It has one purpose: the same progress on every device.

## Two ways to sign in

Decided by the owner on 25 December 2026: **Google** and a **link by email**. Neither needs a password, so the app never has one to lose.

**Google comes first.** The link by email needs a domain of our own (see the end of this page) and follows once there is one. The tables and the API are planned for both from the start, so that nothing has to change then.

### Why there is no cookie

The web app is on GitHub Pages and the API on Vercel, so they are two different sites. Browsers block or limit cookies between sites, and signing in would fail for some readers. So the API gives the app a random token, and the app sends it with each request in the `Authorization` header.

- The token is kept in `localStorage`. A script from someone else could read it there. So the rule of today stays: no scripts from other servers, and no HTML from outside in a page.
- The database keeps only a SHA-256 hash of the token. Someone who reads the database can't sign in with it.
- A token ends when the reader signs out, deletes the account, or doesn't use it for 90 days.

### Google

1. The app makes a random secret, keeps it in this tab, and opens the API's address for Google with a hash of the secret.
2. The API sends the reader to Google with `state`, `nonce` and PKCE, and asks only for the email address (`openid email`), not for the name or the picture.
3. Google sends the reader back to the API, which checks the answer and opens the app with a code. The code works once, for one minute, and stands after the `#`, so that no server gets it with the address.
4. The app exchanges the code and its secret for a token. Without the secret the code is worthless, so nobody can sign a reader in to a foreign account with a prepared link.

The API doesn't keep any of Google's tokens.

### Link by email

1. The reader enters an address. The answer is always the same, whether there is an account or not.
2. The link works once, for 15 minutes. The database keeps only its hash.
3. The link opens a page with a button "Sign in". Some mail programs open every link to check it, and without the button they would use it up.
4. The API limits how many links one address and one connection can ask for. It counts in the database, because on Vercel nothing in the memory is sure to stay between two requests.

### One person, one account

The same address leads to the same account in both ways, but only when it is certain that both belong to the same person:

- A link by email proves it.
- Google proves it for addresses that Google itself manages: `@gmail.com`, and Google Workspace (the answer then has `hd`). For any other address it may have changed hands since. If an account with that address already exists, the reader confirms once with a link by email. As long as there is only Google, this can't happen: every account is found by Google's number and not by its address.

After that, the account knows Google's fixed number for the person (`sub`), and a new address at Google changes nothing.

## What the database holds

| Table | Content |
|---|---|
| `User` | email address, when the account was made |
| `Identity` | Google's number for the person |
| `Session` | hash of a token, when it was last used |
| `SignInCode` | hash of a link or code, what it is for, when it ends |
| `Progress` | the same data as in the browser today, for each kind: reading places, drill results, cards, study days |

No name, no picture, no list of visited pages. Deleting the account deletes all of it at once. The reader can download everything before that.

The privacy page says today that the app has no accounts and sends nothing to anyone. It changes in the same pull request that switches accounts on, in English and in Albanian.

## What only the owner can do

None of this is needed before the API is built and tested. It runs in CI with a database of its own, with a stand-in for Google, and without sending emails.

1. **Vercel and Neon:** create a project at each, and enter the addresses of the database in Vercel's settings.
2. **Google:** register the app in the Google Cloud console as a web application, with the API's address as the only place that Google may send readers back to. Then publish it: while it is in testing, only people on a list can sign in.
3. **Email, later:** choose a service that sends the emails. Such services want proof that the sender's address is yours, so this needs a **domain of your own**, which costs a yearly fee. Google works without it.

The secrets go only into Vercel's settings, never into the repository or a chat.
