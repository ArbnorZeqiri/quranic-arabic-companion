# Accounts (planned)

How signing in will work, and why. Nothing of this is built yet. The steps are in the [roadmap](ROADMAP.md).

An account is optional. It has one purpose: the same progress on every device.

## Two ways to sign in

Decided by the owner on 25 December 2026: **Google** and a **link by email**. Neither needs a password, so the app never has one to lose.

**Google comes first.** The link by email needs a domain of our own (see the end of this page) and follows once there is one.

### A token instead of a cookie

The web app is on GitHub Pages and the API on Vercel, so they are two different sites. Browsers block or limit cookies between sites, and signing in would fail for some readers. So the API gives the app a random token, and the app sends it with each request in the `Authorization` header. The API accepts requests only from the app's own origin.

The token is kept in `localStorage`, where a script could read it. What protects it:

- No scripts from other servers and no HTML from outside in a page, as today. A Content-Security-Policy in `index.html` makes the browser enforce that.
- **All GitHub Pages of one GitHub account share one origin.** A script in any other project under the same `github.io` address could read the token, and the policy of this app can't stop that. So nothing from strangers belongs in those projects. Only a domain of its own separates the app from them.
- The database keeps only a SHA-256 hash of the token. Someone who reads the database can't sign in with it.
- A token ends when the reader signs out, deletes the account, or doesn't use it for 90 days. "Sign out on all devices" ends all of them, for example after a device was lost.

### Google

1. The app makes a random secret, keeps it in `sessionStorage` (only this tab), and opens the API's address for Google with a hash of the secret and the language, `en` or `sq`.
2. The API sends the reader to Google with `state`, `nonce` and PKCE, and asks for `openid email`. Google wants at least one of email and profile with `openid`, and the email address is the smaller one. The API doesn't store it.
3. Google sends the reader back to the API. A library checks the answer: signature, issuer, audience, expiry and nonce.
4. The API opens the app with a code. The code works once, for one minute, and stands after the `#`, so that no server gets it with the address. The app takes it out of the address at once.
5. The app exchanges the code and its secret for a token. It sends both in the body of the request, never in the address, because addresses end up in logs. Without the secret the code is worthless, so nobody can sign a reader in to a foreign account with a prepared link.

If the secret is gone when the reader comes back, the app says "please try again" instead of staying on an empty page. That may happen on an iPhone when the app was opened from the home screen, and has to be tried there.

Three rules without which this isn't safe:

- **The address for step 4 comes only from the API's own settings.** The request can choose nothing but the language. Whoever starts a sign-in knows its secret. If they could also choose the address, they would get another person's code, and with it the account.
- **A code is read and used up in one step in the database** (one `DELETE … RETURNING`), so that two requests at the same time can't both use it.
- **`state` is encrypted, not only signed, and ends after 10 minutes.** It holds what the API has to remember between steps 2 and 3, also the secret part of PKCE. Everyone who sees the address could read a value that is only signed.

Because of `state`, a visitor who only starts a sign-in leaves nothing in the database. The API doesn't keep any of Google's tokens.

### Link by email (later)

1. The reader enters an address. The answer is always the same, whether there is an account or not.
2. The link works once, for 15 minutes. Its code stands after the `#`, and the database keeps only a hash of it.
3. The link opens a page that says **which address it signs in to**, with a button "Sign in". Nothing ties a link to the reader who asked for it, so someone could send a link to their own account, and the address shows it. The button is there because some mail programs open every link to check it, and would use it up.
4. The API limits how many links one address and one connection can ask for. It counts in the database, because on Vercel nothing in the memory is sure to stay between two requests.

### Accounts are never joined by themselves

An account is found only by what the reader signs in with: Google's number for the person (`sub`), or the address that got the link. The same address in both is not enough. Google [says itself](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) that an address it doesn't manage may belong to someone else by now, and then two people would share an account.

So a reader who wants both ways adds the second one in the settings while signed in, and proves it by using it. If it already has an account of its own, the two become one, and the progress of both is kept.

**The second way is added only at the very last step, in the browser that started it.** That step needs three things together: the code, the secret from the start, and the token of the signed-in account. Nothing is added when Google sends the reader back, and nothing by a link alone. Otherwise someone could start this in their own account and send the link to another person, whose sign-in and progress would then belong to the stranger's account.

The page behind such a link says "Add this address to your account" and not "Sign in". In another browser it adds nothing and says why.

### Progress on the device

- **Signing in:** progress that is already on the device may be someone else's. The app asks before it adds it to the account.
- **Signing out:** the app asks whether the progress stays on this device or is removed. On a shared device, the next person shouldn't find it.

## What the database holds

| Table | Content | Deleted |
|---|---|---|
| `User` | when the account was made | with the account |
| `Identity` | Google's number for the person, later also the address for links | with the account |
| `Session` | hash of a token, when it was last used | when signing out, or after 90 days without use |
| `SignInCode` | hash of a code or link, which account or address it is for, when it ends | when it is used, or on the day after it ends |
| `Progress` | the same data as in the browser today, for each kind: reading places, drill results, cards, study days | with the account |
| `RequestCount` (with the links by email) | how many links an address or a connection asked for. A connection is stored as a hash of its IP address with a key that changes every day | after a day |

A task that runs once a day deletes what has ended. More often isn't possible in Vercel's free plan ([limits](https://vercel.com/docs/cron-jobs/usage-and-pricing)).

No name, no picture, no list of visited pages, and no email address as long as there is only Google. The reader can download everything.

Deleting the account deletes all of it from the database at once. Two things outside of it end a little later, and the privacy page has to say so:

- **Neon** keeps the history of the database to restore it after a mistake: 6 hours in the free plan, and 1 day in the paid ones, where it can be set to up to 30 days ([history window](https://neon.com/docs/postgres/backup-restore/history-window)).
- **Vercel** keeps the log of the requests: 1 hour in the free plan ([runtime logs](https://vercel.com/docs/logs/runtime)). The API writes no tokens, codes or email addresses into it. But Vercel itself notes the address of each request, and in step 3 that has Google's code and `state` in it. They are of no use to anyone: the code works once and only with the API's own secret, and `state` is encrypted.

The privacy page says today that the app has no accounts and sends nothing to anyone. It changes in the same pull request that switches accounts on, in English and in Albanian, and `test/privacy.test.ts` with it. It then names Google, Vercel and Neon, and the region.

## What only the owner can do

The API is built and tested without any of this: in CI with a database of its own, with a stand-in for Google, and without sending emails.

### 1. Vercel and Neon

Create a project at each, and enter the addresses of the database in Vercel's settings. Choose Frankfurt for both: `fra1` at Vercel, where new projects otherwise run in Washington, and `aws-eu-central-1` at Neon, which can't be changed later without a new project.

### 2. Google

Register the app in the Google Cloud console as a web application, with the API's address as the only place that Google may send readers back to.

- **Support address:** Google shows readers an email address. It has to be the one of the signed-in Google account or of a Google Group that this account manages ([branding](https://support.google.com/cloud/answer/15549049)). To keep a private address private, create a Google Group for the app first and choose that.
- **Without a domain of our own:** Google asks for a review only if an app wants its name and logo on the sign-in page. Without it, readers see the API's address there instead of the app's name. The app asks for nothing else that needs one ([verification](https://support.google.com/cloud/answer/13463073)).
- **Not certain yet:** Google's [rules](https://developers.google.com/identity/protocols/oauth2/policies) want the home page on "a verified domain under your ownership". `github.io` and `vercel.app` are on the [list of public suffixes](https://publicsuffix.org), so Google should treat our two addresses as domains of their own. Its pages don't say whether it accepts them. **So this registration comes first, before the sign-in is built.** If Google refuses, a domain of our own is needed for Google too.
- **Terms of service:** the same rules want the home page to link to a privacy policy and to terms of service. The app has a privacy page but no terms. The owner decides whether it gets some.

### 3. Email, later

Choose a service that sends the emails. Such services want proof that the sender's address is yours, so this needs a **domain of your own**, which costs a yearly fee.

### What a domain would solve

One domain would make the link by email possible, let Google show the app's name, and separate the app from the other projects under the same `github.io` address.

The secrets go only into Vercel's settings, never into the repository or a chat.
