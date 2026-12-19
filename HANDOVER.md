# Ratnatrayi website: developer handover

These are finished static pages (HTML, CSS, JavaScript). They run on any web server.
The site has no backend of its own. The contact form, newsletter and logins need to be connected to yours.

## Connect the forms and logins

Edit one file: `assets/js/site-config.js`. While a value is empty, that feature stays off and tells the visitor nothing was sent.

```js
window.RATNATRAYI = {
  contactUrl:    'https://www.ratnatrayi.in/handlers/contact.php',
  newsletterUrl: 'https://www.ratnatrayi.in/handlers/newsletter.php',
  investorLogin: { url: 'https://portal.example.com/login', mode: 'post', resetUrl: 'https://portal.example.com/reset' },
  partnerLogin:  { url: 'https://partners.example.com',     mode: 'redirect', resetUrl: '' }
};
```

Addresses must be `https://`. Plain `http://` is refused, except on localhost for testing.
The file is public, so it must never contain passwords or keys.

### What each form sends

| Form | Method | Fields |
|---|---|---|
| Contact | POST, `multipart/form-data`, by `fetch` | `name`, `email`, `phone`, `service`, `message`, `consent`, `website` |
| Newsletter | POST, `multipart/form-data`, by `fetch` | `email`, `form` (`hero`, `article` or `footer`), `slug` (articles only), `website` |
| Logins | Normal browser form POST | `client_id`, `password`, `remember` |

- **Contact and newsletter:** any 2xx answer shows the success message. Anything else, or no answer in 20 seconds, shows an error and keeps what the visitor typed.
- **`website` is a spam trap.** People never see it. If it has a value, discard the submission.
- **Different domain?** That server must allow this site's origin (CORS).

### Logins

- `mode: 'post'` sends the visitor's details straight to `url`. The page's JavaScript never reads or stores the password.
- `mode: 'redirect'` sends the Logins menu to `url`. Use this if your portal provider has its own login page. This is usually the safer choice.
- While `url` is empty, pressing Sign in shows "Portal coming soon" and sends nothing.

## The existing PHP handlers

The live site's handlers also expect `csrf_token` and `form_ts`, which PHP generates for each visitor. A static page cannot create them, so they were removed. Either:

1. move these pages back into the PHP templates and print both hidden fields inside each form (they are then sent automatically), or
2. give the handlers another way to verify requests.

Do not simply switch the check off.

## Your server must handle

- Validating every field again. The browser checks are only for convenience.
- CSRF protection, rate limiting and login lockouts.
- Secure sessions, HTTPS and password storage.
- Storing contact details and consent in line with the privacy policy.

## Files

| Path | What it is |
|---|---|
| `assets/css/style.css`, `assets/js/main.js` | The original site's files, unchanged |
| `assets/css/studio.css`, `assets/js/studio.js` | The redesign: styling and motion |
| `assets/js/site-config.js`, `assets/js/forms.js` | Connections, and how the forms behave |
| `_original/`, `_version-1/`, `.claude/` | Reference copies and tooling. Do not upload these |

GSAP 3.15.1 and Lenis 1.3.30 load from jsDelivr, pinned with integrity hashes. Fonts load from Google Fonts. If your policy forbids outside files, host copies yourself.

## Before launch

- The first-visit notice says "SEBI registered", but the footer, FAQ and disclaimer say registration is under process.
- The three PDFs and the fee calculator in `assets/files/` are placeholders. Replace them, then remove the "Sample for now" notes in `investor-corner/index.html`.
- Compliance should approve the short descriptions on the Investor Corner cards, which were written for the redesign.
- Complaint Status, the Disclaimer and one FAQ answer still contain draft or placeholder text.
- Compliance should approve the illustrative circles in the home page strategy cards.
- Canonical and article share links still point to the demo address.
