/**
 * Google sign-in for the Saakh app, hosted on the Firebase auth domain so the
 * redirect flow works in every browser.
 *
 * The app opens  /signin.html?return=<app address>&state=<random>
 * and gets back  <app address>#id_token=<Firebase ID token>&state=<same random>
 * The app then exchanges the token with its own server (POST /v1/auth/google).
 */
(function () {
  'use strict';

  var KEY = 'saakh.signin';
  var PRIVATE_HOST = /^(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/;
  // Add the https origin of a published web build here, for example 'https://app.example.com'.
  var WEB_ORIGINS = [];

  var statusEl = document.getElementById('status');
  var backEl = document.getElementById('back');
  var retryEl = document.getElementById('retry');

  /**
   * The token is only ever handed to the installed app (saakh://), to a development
   * copy on this computer or local network (Expo Go, localhost), or to a listed web origin.
   */
  function allowed(url) {
    if (/^saakh:\/\/[\w\-./]*$/.test(url)) return true;
    var local = /^(exp|http):\/\/([^/:?#@\s]+)(:\d{1,5})?(\/[\w\-./]*)?$/.exec(url);
    if (local) return PRIVATE_HOST.test(local[2]);
    var web = /^(https:\/\/[^/?#@\s]+)(\/[\w\-./]*)?$/.exec(url);
    return Boolean(web && WEB_ORIGINS.indexOf(web[1]) !== -1);
  }

  function read() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || 'null');
    } catch (error) {
      return null;
    }
  }
  function save(request) {
    sessionStorage.setItem(KEY, JSON.stringify(request));
  }

  function show(message) {
    statusEl.textContent = message;
  }

  /** Sends the person back to the app; the link is a fallback if the browser blocks the jump. */
  function leave(request, fragment, message) {
    sessionStorage.removeItem(KEY);
    var target = request.back + '#' + fragment + '&state=' + encodeURIComponent(request.state);
    show(message);
    backEl.href = target;
    backEl.hidden = false;
    location.replace(target);
  }

  function start(request) {
    request.started = true;
    save(request);
    var provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return firebase.auth().signInWithRedirect(provider);
  }

  function fail(request, message) {
    show(message);
    if (!request) return;
    retryEl.hidden = false;
    retryEl.onclick = function () {
      retryEl.hidden = true;
      show('Opening Google sign-in…');
      start(request).catch(function () { fail(request, 'Google sign-in could not start. Check your connection.'); });
    };
  }

  var params = new URLSearchParams(location.search);
  var stored = read();
  var request = stored;
  if (params.has('return')) {
    var back = params.get('return');
    var state = params.get('state') || '';
    if (!allowed(back) || !/^[\w-]{8,64}$/.test(state)) {
      sessionStorage.removeItem(KEY);
      show('This sign-in link is not valid. Go back to the Saakh app and try again.');
      return;
    }
    // A reload after returning from Google keeps the "already started" mark.
    request = stored && stored.back === back && stored.state === state ? stored : { back: back, state: state, started: false };
    save(request);
  }
  if (!request) {
    show('Open Google sign-in from the Saakh app.');
    return;
  }

  firebase.auth().getRedirectResult().then(function (result) {
    if (result && result.user) {
      return result.user.getIdToken().then(function (idToken) {
        // Nothing stays signed in on this page; the app keeps its own session.
        return firebase.auth().signOut().catch(function () {}).then(function () {
          leave(request, 'id_token=' + encodeURIComponent(idToken), 'Signed in. Returning to Saakh…');
        });
      });
    }
    if (request.started) return fail(request, 'Google sign-in did not finish.');
    return start(request);
  }).catch(function (error) {
    console.error(error);
    if (error && error.code === 'auth/network-request-failed') return fail(request, 'No connection. Check your internet and try again.');
    return fail(request, 'Google sign-in did not finish.');
  });
})();
