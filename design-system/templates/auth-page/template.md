# Authentication page

How do I get in, and how do I get back in when I can't?

## Use when

- A product brings people to its own sign-in, password recovery or verification screen. The product supplies the authentication services and owns the session.

## Not for

- sign-up with a profile, a plan choice or terms to accept → `form-wizard`.
- sign-in on an identity provider's hosted page → `page-shell`.
- a page that cannot be shown (403, 404, maintenance) → `status-page`.
- changing my password or two-step settings while signed in → `settings-page`.
- confirming a risky action with a password or code inside the app → `page-shell`.
- accepting an invitation to a workspace → `page-shell`.
- proving identity through a carrier or an ID document → `page-shell`.

## Frame

Keep the field edges and avoid framing the whole form again.

Use `PageShell width="narrow"`. The product name and one heading share the form’s column. Show the reason for returning above the form, then provider actions if available, and recovery and help links. The product layout supplies the background and logo.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `SignInForm` | Required | Identifier, password and the outcome of signing in | Keep the identifier when credentials do not match. |
| `ForgotForm` | Required | Request a reset link and confirm that the request was received | Use the same receipt for any identifier. |
| `ResetForm` | Required | New password and the product’s rules | Show the service’s rules before the first attempt. |
| `CodeForm` | Required | Destination, verification code and resend timer | Keep the way to request another code next to the input. |
| `AuthNotice` | Required | Reason for returning or a link that expired | Explain why the person arrived here. |
| `AuthLinks` | Required | Ways to recover access and reach support | Offer a way out after a refusal or an expired link. |
| `ProviderButtons` | Optional | Product-owned provider links | Show only the providers a product supports. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Product name and where people go after signing in | `product` | Harbor, home | Yes |
| Identifier used to sign in | `identifier` | Email address | Yes |
| Password rules enforced by the service | `passwordRules` | At least 12 characters | Yes |
| Which authentication screens the product offers | `kinds` | All four | No |
| Code length, masked destination, expiry and resend delay | `code` | Six digits, email, 10 minutes, 30 seconds | No |
| Sign-in providers offered by the product | `providers` | Korean example only | No |
| The service’s lockout policy | `lockout` | Five attempts, 15 minutes | No |
| Where to get help | `support` | Contact support | No |

## Composition

- Pass `kind` and the service callbacks from your route. The callbacks implement sign-in, reset requests, password changes, code checks and resends. The product owns authentication, session storage and navigation after success. Configure the home and support links for that product. `contentIn(f)` in `content.ts` returns the example in the reader’s language; a product with one language can write plain strings.
- A rejected promise means the service could not be reached. Return the documented status for a refusal. Invalid credentials share one message. A reset request always returns the same receipt whether the identifier is registered or unknown.
- Use the server’s password rules and lockout policy. The service enforces expiry, rate limits and lockouts. The client displays the deadline and the masked destination supplied by the product. Resend delays are expressed in seconds.
- Replace the Korean example’s provider links with the product’s sign-in routes. Provider actions leave this form through those routes.

## States

| State | Story |
| --- | --- |
| Sign in | `SignIn` |
| Session expired | `SignInSessionExpired` |
| Required fields missing | `SignInInvalid` |
| Invalid credentials | `SignInWrong` |
| Sign-in locked | `SignInLocked` |
| Signing in | `SignInSubmitting` |
| Service unreachable | `SignInFailed` |
| Second step required | `SignInNeedsCode` |
| Provider links | `WithProviders` |
| Request reset link | `Forgot` |
| Reset request received | `ForgotSent` |
| Too many requests | `ForgotRateLimited` |
| Set new password | `Reset` |
| Password rule unmet | `ResetWeak` |
| Password changed | `ResetDone` |
| Reset link expired | `ResetExpiredLink` |
| Verify code | `Verify` |
| Incorrect code | `VerifyWrong` |
| Code expired | `VerifyExpired` |
| Code resent, cooldown active | `VerifyResend` |
| Too many code attempts | `VerifyLocked` |
| Code verified | `VerifyDone` |
| Long identifier or destination | `LongText` |
