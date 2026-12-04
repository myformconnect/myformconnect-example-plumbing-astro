import { attachFieldValidation } from './validation.js';

/**
 * Client-side progressive enhancement for /prepare-for-service:
 * - Conditional follow-up fields & active-leak safety notice
 * - Progress indicator across sections
 * - Photo (up to 5) & video (up to 1) drag-and-drop, preview, validation, and removal
 * - Inline field validation and AJAX FormData submission (no manual Content-Type header)
 */
const MAX_PHOTOS = 5;
const MAX_VIDEO = 1;
const MAX_FILE_BYTES = 100 * 1024 * 1024; // Safety guard matching backend upload limit

const ALLOWED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_EXTS = ['mp4', 'mov', 'webm'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];

function getExtension(filename) {
  const parts = String(filename || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function initPreparationForm() {
  const form = document.getElementById('service-preparation-form');
  if (!(form instanceof HTMLFormElement)) return;

  const validator = attachFieldValidation(form);

  const successPanel = document.getElementById('prep-success-panel');
  const successAttachmentsEl = document.getElementById('prep-success-attachments');
  const submitAnotherBtn = document.getElementById('prep-submit-another');
  const submitBtn = document.getElementById('prep-submit-btn');
  const statusEl = document.getElementById('prep-form-status');
  const progressBar = document.getElementById('prep-progress-fill');
  const progressText = document.getElementById('prep-progress-label');

  // Conditional controls
  const otherServiceWrap = document.getElementById('other-service-wrap');
  const otherSymptomsWrap = document.getElementById('other-symptoms-wrap');
  const previousRepairWrap = document.getElementById('previous-repair-wrap');
  const safetyNotice = document.getElementById('active-leak-safety-notice');

  function toggleConditional(name, triggerValue, container, inputId) {
    if (!container) return;
    const inputs = form.querySelectorAll(`input[name="${name}"]`);
    const shouldShow = Array.from(inputs).some((el) => el.checked && el.value === triggerValue);
    container.hidden = !shouldShow;
    if (!shouldShow && inputId) {
      const target = document.getElementById(inputId);
      if (target && 'value' in target) target.value = '';
    }
  }

  function updateSafetyNotice() {
    if (!safetyNotice) return;
    const leakActive = form.querySelector('input[name="leak_status"][value="Yes, water is actively leaking"]')?.checked;
    const activeDamage = form.querySelector('input[name="property_impact"][value="Yes, actively causing damage"]')?.checked;
    const emergencyUrgency = form.querySelector(
      'input[name="service_urgency"][value="Emergency — active serious leak or immediate concern"]'
    )?.checked;
    const electricalHazard = form.querySelector(
      'input[name="safety_concerns"][value="Water near electrical equipment"]'
    )?.checked;
    const spreadingWater = form.querySelector(
      'input[name="safety_concerns"][value="Water spreading into another room"]'
    )?.checked;

    const show = Boolean(activeDamage || emergencyUrgency || (leakActive && (electricalHazard || spreadingWater)));
    safetyNotice.hidden = !show;
  }

  function updateProgress() {
    if (!progressBar || !progressText) return;
    const sections = Array.from(form.querySelectorAll('.prep-section'));
    let completed = 0;

    sections.forEach((section) => {
      const inputs = Array.from(section.querySelectorAll('input, select, textarea')).filter(
        (el) => el.type !== 'file' && el.type !== 'hidden' && el.name !== '_gotcha'
      );
      const hasValue = inputs.some((el) => {
        if (el.type === 'checkbox' || el.type === 'radio') return el.checked;
        return el.value.trim().length > 0;
      });
      if (hasValue) completed += 1;
    });

    if (selectedPhotos.length > 0 || selectedVideo !== null) {
      completed = Math.min(sections.length, completed + 1);
    }

    const percent = Math.round((completed / sections.length) * 100);
    progressBar.style.width = `${percent}%`;
    progressText.textContent = `${completed} of ${sections.length} sections started`;
  }

  form.addEventListener('change', () => {
    toggleConditional('service_required', 'Other', otherServiceWrap, 'other-service-input');
    toggleConditional('observed_symptoms', 'Other', otherSymptomsWrap, 'other-symptoms-input');
    toggleConditional('previous_repair_attempted', 'Yes', previousRepairWrap, 'previous-repair-input');
    updateSafetyNotice();
    updateProgress();
  });

  form.addEventListener('input', updateProgress);

  // File upload state
  let selectedPhotos = [];
  let selectedVideo = null;
  let photoPreviewUrls = [];

  const photoInput = document.getElementById('photos-input');
  const photoDropZone = document.getElementById('photos-drop-zone');
  const photoBrowseBtn = document.getElementById('photos-browse-btn');
  const photoListEl = document.getElementById('photos-file-list');
  const photoErrorEl = document.getElementById('photos-error');

  const videoInput = document.getElementById('video-input');
  const videoDropZone = document.getElementById('video-drop-zone');
  const videoBrowseBtn = document.getElementById('video-browse-btn');
  const videoListEl = document.getElementById('video-file-list');
  const videoErrorEl = document.getElementById('video-error');

  function showUploadError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function clearUploadError(el) {
    if (!el) return;
    el.textContent = '';
    el.hidden = true;
  }

  function syncNativeInput(inputEl, files) {
    if (!inputEl || typeof DataTransfer === 'undefined') return;
    const dt = new DataTransfer();
    files.forEach((file) => dt.items.add(file));
    inputEl.files = dt.files;
  }

  function renderPhotos() {
    if (!photoListEl) return;
    photoPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    photoPreviewUrls = [];
    photoListEl.innerHTML = '';

    selectedPhotos.forEach((file, index) => {
      const item = document.createElement('li');
      item.className = 'upload-file-item';

      const info = document.createElement('div');
      info.className = 'upload-file-item__info';

      const thumb = document.createElement('img');
      thumb.className = 'upload-file-item__thumb';
      thumb.alt = `Preview of ${file.name}`;
      const url = URL.createObjectURL(file);
      photoPreviewUrls.push(url);
      thumb.src = url;

      const textWrap = document.createElement('div');
      textWrap.style.minWidth = '0';

      const nameEl = document.createElement('div');
      nameEl.className = 'upload-file-item__name';
      nameEl.textContent = file.name;

      const sizeEl = document.createElement('div');
      sizeEl.className = 'upload-file-item__size';
      sizeEl.textContent = formatFileSize(file.size);

      textWrap.append(nameEl, sizeEl);
      info.append(thumb, textWrap);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'upload-file-item__remove';
      removeBtn.textContent = 'Remove';
      removeBtn.setAttribute('aria-label', `Remove ${file.name}`);
      removeBtn.addEventListener('click', () => {
        selectedPhotos.splice(index, 1);
        syncNativeInput(photoInput, selectedPhotos);
        clearUploadError(photoErrorEl);
        renderPhotos();
        updateProgress();
      });

      item.append(info, removeBtn);
      photoListEl.appendChild(item);
    });
  }

  function renderVideo() {
    if (!videoListEl) return;
    videoListEl.innerHTML = '';
    if (!selectedVideo) return;

    const item = document.createElement('li');
    item.className = 'upload-file-item';

    const info = document.createElement('div');
    info.className = 'upload-file-item__info';

    const textWrap = document.createElement('div');
    textWrap.style.minWidth = '0';

    const nameEl = document.createElement('div');
    nameEl.className = 'upload-file-item__name';
    nameEl.textContent = selectedVideo.name;

    const sizeEl = document.createElement('div');
    sizeEl.className = 'upload-file-item__size';
    sizeEl.textContent = formatFileSize(selectedVideo.size);

    textWrap.append(nameEl, sizeEl);
    info.appendChild(textWrap);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'upload-file-item__remove';
    removeBtn.textContent = 'Remove';
    removeBtn.setAttribute('aria-label', `Remove ${selectedVideo.name}`);
    removeBtn.addEventListener('click', () => {
      selectedVideo = null;
      syncNativeInput(videoInput, []);
      clearUploadError(videoErrorEl);
      renderVideo();
      updateProgress();
    });

    item.append(info, removeBtn);
    videoListEl.appendChild(item);
  }

  function handlePhotoFiles(fileList) {
    clearUploadError(photoErrorEl);
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const next = [...selectedPhotos];
    for (const file of incoming) {
      const ext = getExtension(file.name);
      const validType = ALLOWED_IMAGE_TYPES.includes(file.type) || ALLOWED_IMAGE_EXTS.includes(ext);
      if (!validType) {
        showUploadError(photoErrorEl, 'Please select JPG, JPEG, PNG, or WebP image files.');
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        showUploadError(photoErrorEl, 'Some selected files are too large. Please choose smaller files and try again.');
        continue;
      }
      if (next.length >= MAX_PHOTOS) {
        showUploadError(photoErrorEl, `You can upload up to ${MAX_PHOTOS} photos.`);
        break;
      }
      const duplicate = next.some((existing) => existing.name === file.name && existing.size === file.size);
      if (!duplicate) {
        next.push(file);
      }
    }

    selectedPhotos = next;
    syncNativeInput(photoInput, selectedPhotos);
    renderPhotos();
    updateProgress();
  }

  function handleVideoFiles(fileList) {
    clearUploadError(videoErrorEl);
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    if (incoming.length > MAX_VIDEO) {
      showUploadError(videoErrorEl, 'Please upload up to 1 video file.');
    }

    const file = incoming[0];
    const ext = getExtension(file.name);
    const validType = ALLOWED_VIDEO_TYPES.includes(file.type) || ALLOWED_VIDEO_EXTS.includes(ext);

    if (!validType) {
      showUploadError(videoErrorEl, 'Please select an MP4, MOV, or WebM video file.');
      syncNativeInput(videoInput, selectedVideo ? [selectedVideo] : []);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      showUploadError(videoErrorEl, 'Some selected files are too large. Please choose smaller files and try again.');
      syncNativeInput(videoInput, selectedVideo ? [selectedVideo] : []);
      return;
    }

    selectedVideo = file;
    syncNativeInput(videoInput, [selectedVideo]);
    renderVideo();
    updateProgress();
  }

  function wireDropZone(dropZone, onFiles) {
    if (!dropZone) return;
    ['dragenter', 'dragover'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.remove('is-dragover');
      });
    });
    dropZone.addEventListener('drop', (e) => {
      onFiles(e.dataTransfer?.files);
    });
  }

  photoBrowseBtn?.addEventListener('click', () => photoInput?.click());
  photoInput?.addEventListener('change', () => {
    handlePhotoFiles(photoInput.files);
  });
  wireDropZone(photoDropZone, handlePhotoFiles);

  videoBrowseBtn?.addEventListener('click', () => videoInput?.click());
  videoInput?.addEventListener('change', () => {
    handleVideoFiles(videoInput.files);
  });
  wireDropZone(videoDropZone, handleVideoFiles);

  // Submission
  let isSubmitting = false;
  const defaultBtnText = submitBtn ? submitBtn.textContent : 'Send Plumbing Details';

  function showFormError(message) {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.className = 'form-status form-status--error';
    statusEl.textContent = message;
  }

  function clearFormError() {
    if (!statusEl) return;
    statusEl.hidden = true;
    statusEl.textContent = '';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (validator && !validator.validate()) {
      showFormError('Please check the highlighted fields above and enter valid details.');
      return;
    }

    const oversized = [...selectedPhotos, ...(selectedVideo ? [selectedVideo] : [])].some(
      (file) => file.size > MAX_FILE_BYTES
    );
    if (oversized) {
      showFormError('Some selected files are too large. Please choose smaller files and try again.');
      return;
    }

    isSubmitting = true;
    clearFormError();
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending details…';
    }

    const formData = new FormData(form);
    // Ensure file attachments match the exact validated & non-removed selections
    formData.delete('photos');
    selectedPhotos.forEach((file) => formData.append('photos', file));
    formData.delete('video');
    if (selectedVideo) {
      formData.append('video', selectedVideo);
    }

    const hadPhotos = selectedPhotos.length > 0;
    const hadVideo = selectedVideo !== null;
    const uploadedCount = selectedPhotos.length + (selectedVideo ? 1 : 0);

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
        selectedPhotos = [];
        selectedVideo = null;
        renderPhotos();
        renderVideo();
        toggleConditional('service_required', 'Other', otherServiceWrap, 'other-service-input');
        toggleConditional('observed_symptoms', 'Other', otherSymptomsWrap, 'other-symptoms-input');
        toggleConditional('previous_repair_attempted', 'Yes', previousRepairWrap, 'previous-repair-input');
        updateSafetyNotice();
        updateProgress();

        if (successAttachmentsEl) {
          if (uploadedCount > 0) {
            const mediaLabel =
              hadPhotos && hadVideo ? 'photos and video' : hadPhotos ? 'photos' : 'video';
            successAttachmentsEl.hidden = false;
            successAttachmentsEl.textContent = `Your attached ${mediaLabel} (${uploadedCount} file${
              uploadedCount === 1 ? '' : 's'
            }) ${uploadedCount === 1 ? 'was' : 'were'} included with your submission.`;
          } else {
            successAttachmentsEl.hidden = true;
            successAttachmentsEl.textContent = '';
          }
        }

        form.hidden = true;
        if (successPanel) {
          successPanel.hidden = false;
          successPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        let errorMessage = 'We could not send your plumbing details right now. Please try again.';
        try {
          const data = await response.json();
          if (data?.error || data?.message) {
            errorMessage = data.error || data.message;
          }
        } catch {
          // Ignore parse errors
        }
        showFormError(errorMessage);
      }
    } catch {
      showFormError('A network error prevented your form from sending. Please check your connection and try again.');
    } finally {
      isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnText;
      }
    }
  });

  submitAnotherBtn?.addEventListener('click', () => {
    if (successPanel) successPanel.hidden = true;
    form.hidden = false;
    clearFormError();
    updateProgress();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  updateProgress();
}

initPreparationForm();
