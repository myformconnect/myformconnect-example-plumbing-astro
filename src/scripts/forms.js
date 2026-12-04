import { attachFieldValidation } from './validation.js';

/**
 * Attach AJAX FormData submission handling to standard contact and service forms.
 * Leaves multipart Content-Type unset so the browser sets the boundary automatically.
 *
 * @param {string} formId
 * @param {{ loadingText?: string; successMessage?: string }} [options]
 */
export function bindAjaxForm(
  formId,
  {
    loadingText = 'Sending…',
    successMessage = 'Thank you. Your details have been received and we will be in touch soon.',
  } = {}
) {
  const form = document.getElementById(formId);
  if (!(form instanceof HTMLFormElement)) return;

  const validator = attachFieldValidation(form);
  const submitBtn = form.querySelector('button[type="submit"]');
  const statusEl = form.querySelector('[data-form-status]');
  const defaultBtnText = submitBtn ? submitBtn.textContent : '';
  let isSubmitting = false;

  function showStatus(type, message) {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.className = `form-status form-status--${type}`;
    statusEl.textContent = message;
  }

  function clearStatus() {
    if (!statusEl) return;
    statusEl.hidden = true;
    statusEl.textContent = '';
    statusEl.className = 'form-status';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (validator && !validator.validate()) {
      showStatus('error', 'Please check the highlighted fields above and enter valid details.');
      return;
    }

    isSubmitting = true;
    clearStatus();

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = loadingText;
    }

    const formData = new FormData(form);

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: formData,
      });

      if (response.ok) {
        form.reset();
        validator?.clear();
        showStatus('success', successMessage);
      } else {
        let serverMessage = 'We could not send your request right now. Please check your details and try again.';
        try {
          const data = await response.json();
          if (data?.error || data?.message) {
            serverMessage = data.error || data.message;
          }
        } catch {
          // Ignore non-JSON error body
        }
        showStatus('error', serverMessage);
      }
    } catch {
      showStatus(
        'error',
        'A network error prevented your form from sending. Please check your connection and try again.'
      );
    } finally {
      isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnText;
      }
    }
  });
}
