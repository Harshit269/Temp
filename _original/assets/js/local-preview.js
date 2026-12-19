/* Local copy only: the contact and newsletter forms need the live server's PHP handlers,
   so stop them here and say so. Remove this file once the forms have a real backend. */
document.querySelectorAll('form[data-local-form]').forEach(function (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    window.alert('This is a local copy of the site, so nothing was sent.');
  });
});
