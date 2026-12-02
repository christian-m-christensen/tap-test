// Tap test, static version. One script shared by all pages.
// Each page says which test it is with <body data-test="...">.
(function (root) {
  'use strict';

  var WAIT_SECONDS = 8;

  function browserName(userAgent) {
    if (/EdgiOS|EdgA|Edg\//.test(userAgent)) return 'Edge';
    if (/CriOS|Chrome\//.test(userAgent)) return 'Chrome';
    if (/FxiOS|Firefox\//.test(userAgent)) return 'Firefox';
    if (/Version\//.test(userAgent) && /Safari/.test(userAgent)) return 'Safari';
    return 'unknown browser';
  }

  // A page reached by tapping a link inside the browser has a referrer.
  // A page opened from Notes or typed into the address bar has none.
  function reachedByTapInBrowser(doc) {
    return doc.referrer !== '';
  }

  function replacePage(doc, heading, text) {
    var main = doc.querySelector('main');
    var h1 = doc.createElement('h1');
    var p = doc.createElement('p');
    h1.textContent = heading;
    p.textContent = text;
    main.textContent = '';
    main.appendChild(h1);
    main.appendChild(p);
  }

  // Submit from a timer, with no tap behind it, like a single sign-on page does.
  function submitWithoutTap(win, form) {
    win.setTimeout(function () {
      form.submit();
    }, 0);
  }

  function setUpCountdown(win) {
    var doc = win.document;
    var button = doc.getElementById('start');
    var status = doc.getElementById('status');

    button.addEventListener('click', function () {
      var secondsLeft = WAIT_SECONDS;
      button.disabled = true;
      status.textContent =
        'Hands off the screen. Going on in ' + secondsLeft + ' seconds.';

      var timer = win.setInterval(function () {
        secondsLeft -= 1;
        if (secondsLeft > 0) {
          status.textContent =
            'Hands off the screen. Going on in ' + secondsLeft + ' seconds.';
          return;
        }
        win.clearInterval(timer);
        status.textContent = 'Going on now.';
        doc.getElementById('go').submit();
      }, 1000);
    });
  }

  function runHop(win) {
    var doc = win.document;
    if (!reachedByTapInBrowser(doc)) {
      replacePage(
        doc,
        'Nothing to do here',
        'This page is a step inside test D. Open test D instead.'
      );
      return;
    }
    var step = new win.URLSearchParams(win.location.search).get('step');
    var formId = step === '1' ? 'next' : 'go';
    submitWithoutTap(win, doc.getElementById(formId));
  }

  function testLinks(pageAddress) {
    var base = pageAddress.replace(/[?#].*$/, '').replace(/index\.html$/, '');
    if (base.slice(-1) !== '/') base += '/';
    return ['a', 'b', 'c', 'd']
      .map(function (name) {
        return 'Test ' + name.toUpperCase() + ': ' + base + name + '.html';
      })
      .join('\n');
  }

  function setUpIndex(win) {
    var doc = win.document;
    var text = testLinks(win.location.href);
    var status = doc.getElementById('copied');
    var cannotCopy =
      'Copying did not work. Select the four lines above and copy them by hand.';

    doc.getElementById('links').textContent = text;
    doc.getElementById('copy').addEventListener('click', function () {
      if (!win.navigator.clipboard) {
        status.textContent = cannotCopy;
        return;
      }
      win.navigator.clipboard.writeText(text).then(
        function () {
          status.textContent = 'Copied. Paste into a new note in Notes.';
        },
        function () {
          status.textContent = cannotCopy;
        }
      );
    });
  }

  function start(win) {
    var doc = win.document;
    var test = doc.body.getAttribute('data-test');
    var browserLabel = doc.getElementById('browser');

    if (browserLabel) {
      browserLabel.textContent = browserName(win.navigator.userAgent);
    }

    if (test === 'index') return setUpIndex(win);
    if (test === 'hop') return runHop(win);
    if (test === 'a') return; // The link in the page is the whole test.

    if (reachedByTapInBrowser(doc)) {
      replacePage(
        doc,
        'Test ' + test.toUpperCase() + ' did not start',
        'You got here by tapping a link inside the browser, and that tap ' +
          'would spoil the result. Open this page from Notes instead.'
      );
      return;
    }

    if (test === 'b') submitWithoutTap(win, doc.getElementById('go'));
    if (test === 'c') setUpCountdown(win);
    // Test D needs no script: its button submits the form in the page.
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      browserName: browserName,
      testLinks: testLinks,
      start: start,
      WAIT_SECONDS: WAIT_SECONDS,
    };
  } else {
    start(root);
  }
})(this);
