/* ==========================================================================
   NexaFlow AI — contact form validation
   Plain, dependency-free client-side validation.

   There is no backend: a valid submit only shows the success state.
   The pure rule functions are exposed on window.NexaFlowValidation so they
   can be unit-tested without a browser.
   ========================================================================== */
(function () {
  'use strict';

  /* Rules ------------------------------------------------------------------ */
  var NAME_MIN = 2;
  var NAME_MAX = 80;
  var SUBJECT_MIN = 5;
  var SUBJECT_MAX = 120;
  var MESSAGE_MIN = 20;
  var MESSAGE_MAX = 1200;

  // Deliberately pragmatic: one @, no spaces, a dot in the domain, 2+ letter TLD.
  var EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

  function isBlank(value) {
    return !value || !String(value).trim();
  }

  function validateName(value) {
    var name = String(value || '').trim();
    if (!name) return 'Please enter your name.';
    if (name.length < NAME_MIN) return 'Your name needs at least ' + NAME_MIN + ' characters.';
    if (name.length > NAME_MAX) return 'Please keep your name under ' + NAME_MAX + ' characters.';
    if (name.indexOf('@') !== -1) return 'Please use the email field for an address, and just your name here.';
    return '';
  }

  function validateEmail(value) {
    var email = String(value || '').trim();
    if (!email) return 'Please enter your work email.';
    if (email.length > 254) return 'That email address is too long.';
    if (!EMAIL_RE.test(email)) return 'Please enter a valid email, for example priya@northwind.com.';
    return '';
  }

  function validateSubject(value) {
    var subject = String(value || '').trim();
    if (!subject) return 'Please add a short subject.';
    if (subject.length < SUBJECT_MIN) return 'Please use at least ' + SUBJECT_MIN + ' characters so we know what this is about.';
    if (subject.length > SUBJECT_MAX) return 'Please keep the subject under ' + SUBJECT_MAX + ' characters.';
    return '';
  }

  function validateMessage(value) {
    var message = String(value || '').trim();
    if (!message) return 'Please tell us a little about what you want to automate.';
    if (message.length < MESSAGE_MIN) return 'Please write at least ' + MESSAGE_MIN + ' characters.';
    if (message.length > MESSAGE_MAX) return 'Please keep your message under ' + MESSAGE_MAX + ' characters (' + (message.length - MESSAGE_MAX) + ' over).';
    return '';
  }

  var rules = {
    name: validateName,
    email: validateEmail,
    subject: validateSubject,
    message: validateMessage
  };

  function validateField(name, value) {
    var rule = rules[name];
    return rule ? rule(value) : '';
  }

  function validateAll(values) {
    var errors = {};
    var valid = true;
    Object.keys(rules).forEach(function (name) {
      var message = rules[name](values ? values[name] : '');
      if (message) {
        errors[name] = message;
        valid = false;
      }
    });
    return { valid: valid, errors: errors };
  }

  /* Form wiring ------------------------------------------------------------ */
  function initForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var success = document.getElementById('form-success');
    var status = document.getElementById('form-status');
    var counter = document.getElementById('message-count');
    var resetBtn = document.getElementById('form-reset');
    var messageInput = form.querySelector('#message');
    var fields = ['name', 'email', 'subject', 'message'];
    var submitted = false;

    function fieldWrap(name) {
      return form.querySelector('.field[data-field="' + name + '"]');
    }

    function inputFor(name) {
      return form.querySelector('#' + name);
    }

    function showError(name, message) {
      var wrap = fieldWrap(name);
      var input = inputFor(name);
      var error = form.querySelector('#' + name + '-error');
      if (!wrap || !input || !error) return;

      wrap.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      var text = error.querySelector('[data-error-text]');
      /* Unhide first, then write the message: the per-field message carries
         role="alert", and a change inside a visible region is what screen
         readers announce. Clear first so a repeated message announces again. */
      error.hidden = false;
      if (text) {
        if (text.textContent === message) text.textContent = '';
        text.textContent = message;
      }
    }

    function clearError(name) {
      var wrap = fieldWrap(name);
      var input = inputFor(name);
      var error = form.querySelector('#' + name + '-error');
      if (!wrap || !input || !error) return;

      wrap.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      var text = error.querySelector('[data-error-text]');
      if (text) text.textContent = '';
      error.hidden = true;
    }

    function setStatus(message) {
      if (!status) return;
      if (message) {
        status.textContent = message;
        status.hidden = false;
      } else {
        status.textContent = '';
        status.hidden = true;
      }
    }

    function readValue(name) {
      var input = inputFor(name);
      return input ? input.value : '';
    }

    function revalidate(name) {
      var message = validateField(name, readValue(name));
      if (message) showError(name, message);
      else clearError(name);
      return !message;
    }

    fields.forEach(function (name) {
      var input = inputFor(name);
      if (!input) return;

      // Only start correcting while typing once the field has been flagged.
      input.addEventListener('input', function () {
        if (counter && name === 'message') {
          counter.textContent = String(readValue('message').length);
        }
        if (submitted || fieldWrap(name).classList.contains('is-invalid')) revalidate(name);
      });

      input.addEventListener('blur', function () {
        if (submitted || !isBlank(readValue(name))) revalidate(name);
      });
    });

    if (counter && messageInput) counter.textContent = String(messageInput.value.length);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submitted = true;

      var values = {};
      fields.forEach(function (name) {
        values[name] = readValue(name);
      });

      var result = validateAll(values);
      var firstInvalid = null;

      fields.forEach(function (name) {
        if (result.errors[name]) {
          showError(name, result.errors[name]);
          if (!firstInvalid) firstInvalid = name;
        } else {
          clearError(name);
        }
      });

      if (firstInvalid) {
        var input = inputFor(firstInvalid);
        setStatus('Please fix the highlighted fields and send again.');
        if (input) {
          input.focus();
          input.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        return;
      }

      setStatus('');
      showSuccess(values);
    });

    function showSuccess(values) {
      if (!success) return;
      var name = String(values.name || '').trim().split(/\s+/)[0];
      var title = document.getElementById('success-title');
      var text = document.getElementById('success-text');

      if (title) title.textContent = name ? 'Thanks, ' + name + ' — your message is ready.' : 'Thanks — your message is ready.';
      if (text) {
        text.textContent = 'In a live deployment this would reach the NexaFlow team at the address on your account, and you would normally hear back within one business day.';
      }

      form.hidden = true;
      success.hidden = false;
      success.focus();
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        submitted = false;
        fields.forEach(clearError);
        setStatus('');
        if (counter) counter.textContent = '0';
        success.hidden = true;
        form.hidden = false;
        var first = inputFor('name');
        if (first) first.focus();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initForm);
  } else {
    initForm();
  }

  window.NexaFlowValidation = {
    validateName: validateName,
    validateEmail: validateEmail,
    validateSubject: validateSubject,
    validateMessage: validateMessage,
    validateField: validateField,
    validateAll: validateAll,
    limits: {
      nameMin: NAME_MIN,
      nameMax: NAME_MAX,
      subjectMin: SUBJECT_MIN,
      subjectMax: SUBJECT_MAX,
      messageMin: MESSAGE_MIN,
      messageMax: MESSAGE_MAX
    }
  };
})();
