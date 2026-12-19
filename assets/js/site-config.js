/* Ratnatrayi: connection settings. This is the only file to edit to connect the forms and logins.
   Leave a value empty ('') and that feature stays safely switched off. See HANDOVER.md.
   This file is public. Never put passwords, API keys or other secrets in it. */
window.RATNATRAYI = {
  // Where the "Send us a message" form on Contact Us is sent (POST)
  contactUrl: '',

  // Where every newsletter sign-up is sent (POST)
  newsletterUrl: '',

  // mode 'post':     our login page sends the client ID and password straight to url
  // mode 'redirect': the Logins menu goes to url, where the portal has its own login page
  investorLogin: { url: '', mode: 'post', resetUrl: '' },
  partnerLogin:  { url: '', mode: 'post', resetUrl: '' }
};
