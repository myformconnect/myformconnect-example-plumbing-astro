/**
 * Shared client-side form validation with inline field error messages.
 * Handles required checks, trimmed whitespace, email/phone/name/date formats,
 * and scrolls the first invalid control into clear view.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_RE = /^[+\d\s().-]+$/;
const LETTER_RE = /\p{L}/u;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isSkippable(el) {
  if (!(el instanceof HTMLElement)) return true;
  if ('disabled' in el && el.disabled) return true;
  if (el.type === 'hidden' || el.type === 'file' || el.type === 'submit' || el.type === 'button') {
    return true;
  }
  if (el.getAttribute('name') === '_gotcha') return true;
  // Skip inputs inside hidden conditional containers
  if (el.closest('[hidden]')) return true;
  return false;
}

function getFieldError(el) {
  if (isSkippable(el)) return '';

  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    if (el.required && !el.checked) {
      return 'Please tick this confirmation box before submitting.';
    }
    return '';
  }

  if (el instanceof HTMLInputElement && el.type === 'radio') {
    if (!el.required) return '';
    const form = el.form;
    if (!form) return '';
    const checked = form.querySelector(`input[type="radio"][name="${CSS.escape(el.name)}"]:checked`);
    return checked ? '' : 'Please choose one of the options.';
  }

  const rawValue = 'value' in el ? String(el.value || '') : '';
  const value = rawValue.trim();

  if ('required' in el && el.required && !value) {
    if (el instanceof HTMLSelectElement) {
      return 'Please select an option.';
    }
    return 'This field is required.';
  }

  if (!value) return '';

  const name = el.getAttribute('name') || '';

  if (el instanceof HTMLInputElement && el.type === 'email') {
    if (!EMAIL_RE.test(value)) {
      return 'Please enter a valid email address (for example, name@example.com).';
    }
  }

  if (el instanceof HTMLInputElement && el.type === 'tel') {
    const digits = value.replace(/\D/g, '');
    if (!PHONE_CHARS_RE.test(value) || digits.length < 7 || digits.length > 15) {
      return 'Please enter a valid phone number (7 to 15 digits).';
    }
  }

  if (name === 'customer_name' || name === 'full_name') {
    if (value.length < 2 || !LETTER_RE.test(value)) {
      return 'Please enter a valid full name.';
    }
  }

  if (name === 'service_address' || name === 'city_suburb') {
    if (value.length < 2) {
      return 'Please enter a valid address or suburb.';
    }
  }

  if (name === 'issue_description' && 'required' in el && el.required) {
    if (value.length < 5) {
      return 'Please enter a brief description of the plumbing issue.';
    }
  }

  if (el instanceof HTMLInputElement && el.type === 'date') {
    if (!ISO_DATE_RE.test(value) || el.validity.badInput || Number.isNaN(Date.parse(value))) {
      return 'Please enter a valid date.';
    }
  }

  return '';
}

function getFieldContainer(el) {
  return el.closest('.form-field') || el.closest('.choice-item')?.parentElement || el.parentElement;
}

function setFieldError(el, message) {
  const container = getFieldContainer(el);
  if (!container) return;

  const choiceTarget = el.closest('.choice-item');
  const visualTarget = choiceTarget || el;

  let errorEl = container.querySelector(':scope > .field-error');
  if (!errorEl && choiceTarget) {
    errorEl = container.querySelector('.field-error');
  }

  if (message) {
    visualTarget.classList.add('is-invalid');
    el.setAttribute('aria-invalid', 'true');

    if (!errorEl) {
      errorEl = document.createElement('p');
      errorEl.className = 'field-error';
      errorEl.setAttribute('role', 'alert');
      if (!el.id) {
        el.id = `field-${Math.random().toString(36).slice(2, 9)}`;
      }
      errorEl.id = `${el.id}-error`;
      container.appendChild(errorEl);
    }

    errorEl.textContent = message;
    el.setAttribute('aria-describedby', errorEl.id);
  } else {
    visualTarget.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
    if (errorEl) {
      errorEl.remove();
    }
    el.removeAttribute('aria-describedby');
  }
}

export function attachFieldValidation(form) {
  if (!(form instanceof HTMLFormElement)) return;

  const controls = () =>
    Array.from(form.querySelectorAll('input, select, textarea')).filter((el) => !isSkippable(el));

  form.addEventListener(
    'blur',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches('input, select, textarea')) return;
      if (isSkippable(target)) return;
      const error = getFieldError(target);
      setFieldError(target, error);
    },
    true
  );

  form.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches('input, textarea')) return;
    if (target.classList.contains('is-invalid') || target.getAttribute('aria-invalid') === 'true') {
      const error = getFieldError(target);
      setFieldError(target, error);
    }
  });

  form.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches('input, select')) return;
    if (
      target.classList.contains('is-invalid') ||
      target.closest('.choice-item')?.classList.contains('is-invalid') ||
      target.getAttribute('aria-invalid') === 'true'
    ) {
      const error = getFieldError(target);
      setFieldError(target, error);
    }
  });

  return {
    validate() {
      let firstInvalid = null;
      for (const el of controls()) {
        const error = getFieldError(el);
        setFieldError(el, error);
        if (error && !firstInvalid) {
          firstInvalid = el;
        }
      }
      if (firstInvalid) {
        firstInvalid.focus({ preventScroll: true });
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
      }
      return true;
    },
    clear() {
      for (const el of Array.from(form.querySelectorAll('input, select, textarea'))) {
        setFieldError(el, '');
      }
    },
  };
}
