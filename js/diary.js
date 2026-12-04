(function () {
  'use strict';

  window.translateFn = window.translateFn || {};
  if (typeof window.translateFn.translateInitialization !== 'function') {
    window.translateFn.translateInitialization = function () {};
  }
  window.globalFn = window.globalFn || {};
  window.globalFn.encrypt = window.globalFn.encrypt || {};

  var FRAME_OPEN = 'diary-frame-open';
  var FRAME_VISIBLE = 'is-visible';
  var BODY_LOCK = 'diary-frame-lock';
  var frameCount = 0;

  function closest(element, selector) {
    if (!element) return null;
    if (element.closest) return element.closest(selector);
    var node = element;
    while (node && node.nodeType === 1) {
      if (node.matches && node.matches(selector)) return node;
      node = node.parentNode;
    }
    return null;
  }

  function articleOf(element) {
    return closest(element, '#article-container') || document;
  }

  function setInputLabels(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var inputs = scope.querySelectorAll('.hbe-input-field');
    for (var i = 0; i < inputs.length; i += 1) {
      var input = inputs[i];
      var label = input.parentNode ? input.parentNode.querySelector('.hbe-input-label-content') : null;
      var text = label && label.textContent.trim() ? label.textContent.trim() : '请输入日记钥匙';
      if (!input.getAttribute('placeholder')) input.setAttribute('placeholder', text);
      if (!input.getAttribute('aria-label')) input.setAttribute('aria-label', text);
    }
  }

  function findContainer(trigger) {
    var teaser = closest(trigger, '[data-diary-teaser]');
    if (teaser) {
      var sibling = teaser.nextElementSibling;
      while (sibling) {
        if (sibling.classList && sibling.classList.contains('hbe-container')) return sibling;
        if (sibling.querySelector) {
          var nested = sibling.querySelector('.hbe-container');
          if (nested) return nested;
        }
        sibling = sibling.nextElementSibling;
      }
    }

    var article = articleOf(trigger);
    if (article.querySelector) return article.querySelector('.hbe-container');
    return document.querySelector('.hbe-container');
  }

  function removeTeaserFor(element) {
    var teaser = null;
    if (element) {
      var sibling = element.previousElementSibling;
      while (sibling && !(sibling.hasAttribute && sibling.hasAttribute('data-diary-teaser'))) {
        sibling = sibling.previousElementSibling;
      }
      teaser = sibling;
    }

    if (!teaser) {
      var article = element ? articleOf(element) : document;
      if (article.querySelector) teaser = article.querySelector('[data-diary-teaser]');
    }

    if (teaser && teaser.parentNode) teaser.parentNode.removeChild(teaser);
  }

  function clearField(container) {
    var input = container.querySelector('.hbe-input-field');
    var error = container.querySelector('.hbe-error');
    if (input) {
      input.value = '';
      var wrapper = closest(input, '.hbe-input');
      if (wrapper) wrapper.classList.remove('hbe-input--filled');
    }
    if (error) error.textContent = '';
  }

  function decorateContainer(container) {
    if (!container || container.getAttribute('data-diary-ready') === 'true') return;
    if (container.classList.contains('hbe-decrypted-content')) return;

    var content = container.querySelector('.hbe-content');
    if (!content) return;

    frameCount += 1;
    var titleId = 'diary-frame-title-' + frameCount;
    var intro = document.createElement('div');
    intro.className = 'diary-frame-intro';
    intro.innerHTML =
      '<p class="diary-frame-kicker">PRIVATE DIARY</p>' +
      '<h2 class="diary-frame-title" id="' + titleId + '">雾中日记</h2>' +
      '<p class="diary-frame-lead">这篇日记被雾遮住了。输入钥匙，展开全文。</p>';

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'diary-frame-close';
    close.setAttribute('data-diary-close', '');
    close.setAttribute('aria-label', '关闭密码相框');
    close.textContent = '\u00d7';

    content.insertBefore(intro, content.firstChild);
    container.appendChild(close);

    container.setAttribute('role', 'dialog');
    container.setAttribute('aria-modal', 'true');
    container.setAttribute('aria-labelledby', titleId);
    if (!container.classList.contains(FRAME_OPEN)) container.setAttribute('aria-hidden', 'true');
    container.setAttribute('data-diary-ready', 'true');
  }

  function openFrame(container, trigger) {
    if (!container) return;
    decorateContainer(container);

    var content = container.querySelector('.hbe-content');
    if (!content) return;

    if (container.__diaryCloseTimer) {
      window.clearTimeout(container.__diaryCloseTimer);
      container.__diaryCloseTimer = null;
    }

    var open = document.querySelector('.hbe-container.diary-frame-open');
    if (open && open !== container) closeFrame(open, { immediate: true, noFocus: true });

    var teaser = closest(trigger, '[data-diary-teaser]');
    var painting = teaser ? teaser.getAttribute('data-diary-painting') : '';
    var title = teaser ? teaser.getAttribute('data-diary-title') : '';
    var titleEl = container.querySelector('.diary-frame-title');
    var input = container.querySelector('.hbe-input-field');

    if (painting) {
      container.style.setProperty('--diary-painting', 'url("' + encodeURI(painting) + '")');
    } else {
      container.style.removeProperty('--diary-painting');
    }

    if (titleEl) titleEl.textContent = title && title.trim() ? title.trim() : '雾中日记';
    clearField(container);

    container.__diaryTrigger = trigger || null;
    container.classList.add(FRAME_OPEN);
    container.setAttribute('aria-hidden', 'false');
    document.body.classList.add(BODY_LOCK);
    if (trigger) trigger.setAttribute('aria-expanded', 'true');

    container.scrollTop = 0;
    content.scrollTop = 0;

    void container.offsetWidth;
    window.requestAnimationFrame(function () {
      container.classList.add(FRAME_VISIBLE);
      window.setTimeout(function () {
        if (container.classList.contains(FRAME_OPEN) && input) {
          input.focus();
          try {
            input.select();
          } catch (error) {
            /* ignore */
          }
        }
      }, 80);
    });
  }

  function closeFrame(container, options) {
    if (!container) return;
    options = options || {};

    container.classList.remove(FRAME_VISIBLE);
    container.setAttribute('aria-hidden', 'true');
    document.body.classList.remove(BODY_LOCK);

    var trigger = container.__diaryTrigger || null;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');

    clearField(container);

    if (container.__diaryCloseTimer) {
      window.clearTimeout(container.__diaryCloseTimer);
      container.__diaryCloseTimer = null;
    }

    var finish = function () {
      container.classList.remove(FRAME_OPEN);
      container.__diaryCloseTimer = null;
      if (!options.noFocus && trigger && document.contains(trigger)) {
        try {
          trigger.focus();
        } catch (error) {
          /* ignore */
        }
      }
      container.__diaryTrigger = null;
    };

    if (options.immediate) {
      finish();
    } else {
      container.__diaryCloseTimer = window.setTimeout(finish, 200);
    }
  }

  function closeAllFrames() {
    var open = document.querySelectorAll('.hbe-container.diary-frame-open');
    for (var i = 0; i < open.length; i += 1) {
      closeFrame(open[i], { immediate: true, noFocus: true });
    }
    document.body.classList.remove(BODY_LOCK);
  }

  function onClick(event) {
    var target = event.target;
    if (!target || target.nodeType !== 1) return;

    var trigger = closest(target, '[data-diary-open]');
    if (trigger) {
      event.preventDefault();
      var container = findContainer(trigger);
      if (container) openFrame(container, trigger);
      return;
    }

    var closeTrigger = closest(target, '[data-diary-close]');
    if (closeTrigger) {
      event.preventDefault();
      var frame = closest(closeTrigger, '.hbe-container');
      if (frame) closeFrame(frame);
      return;
    }

    if (target.classList && target.classList.contains('hbe-container') && target.classList.contains(FRAME_OPEN)) {
      closeFrame(target);
    }
  }

  function onKeydown(event) {
    var open = document.querySelector('.hbe-container.diary-frame-open');
    if (!open) return;

    if (event.key === 'Escape' || event.key === 'Esc') {
      event.preventDefault();
      closeFrame(open);
      return;
    }

    if (event.key !== 'Tab') return;

    var focusables = open.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;

    var first = focusables[0];
    var last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onDecrypt(event) {
    var element = event && event.detail && event.detail.element ? event.detail.element : null;
    var open = document.querySelector('.hbe-container.diary-frame-open');
    if (open) closeFrame(open, { immediate: true, noFocus: true });
    document.body.classList.remove(BODY_LOCK);

    if (element) {
      removeTeaserFor(element);
      element.setAttribute('tabindex', '-1');
      try {
        element.focus({ preventScroll: true });
      } catch (error) {
        try {
          element.focus();
        } catch (fallbackError) {
          /* ignore */
        }
      }
      return;
    }

    var decrypted = document.querySelectorAll('.hbe-decrypted-content');
    for (var i = 0; i < decrypted.length; i += 1) removeTeaserFor(decrypted[i]);
  }

  function sync() {
    var containers = document.querySelectorAll('.hbe-container');
    for (var i = 0; i < containers.length; i += 1) {
      decorateContainer(containers[i]);
      setInputLabels(containers[i]);
    }

    var decrypted = document.querySelectorAll('.hbe-decrypted-content');
    for (var j = 0; j < decrypted.length; j += 1) removeTeaserFor(decrypted[j]);

    if (document.body && !document.querySelector('.hbe-container.diary-frame-open')) {
      document.body.classList.remove(BODY_LOCK);
    }
  }

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('hexo-blog-decrypt', onDecrypt);
  document.addEventListener('pjax:start', closeAllFrames);
  document.addEventListener('pjax:complete', sync);
  document.addEventListener('pjax:success', sync);
  document.addEventListener('swup:contentReplaced', sync);
  document.addEventListener('turbo:load', sync);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', sync);
  } else {
    sync();
  }
})();
