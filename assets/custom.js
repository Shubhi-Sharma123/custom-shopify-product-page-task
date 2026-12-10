document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.product-custom[data-section]').forEach(function (box) {
    var id = box.getAttribute('data-section');
    var jsonEl = document.getElementById('ProductData-' + id);
    if (!jsonEl) return;

    var product = JSON.parse(jsonEl.textContent);
    var selectEl = document.getElementById('ProductVariantSelect-' + id);
    var priceEl = document.getElementById('ProductPrice-' + id);
    var compareEl = document.getElementById('ProductComparePrice-' + id);
    var heroImg = document.getElementById('ProductHeroImg-' + id);
    var qtyEl = document.getElementById('ProductQty-' + id);
    var addBtn = document.getElementById('ProductAddBtn-' + id);
    var addLabelEl = document.getElementById('ProductAddBtnLabel-' + id);
    var noticeEl = document.getElementById('ProductNotice-' + id);

    var optionBtns = box.querySelectorAll('.product-custom__option-btn');
    var optionGroups = box.querySelectorAll('.product-custom__option-group');
    var thumbs = box.querySelectorAll('.product-custom__thumb');

    var defaultBtnText = box.getAttribute('data-btn-text') || 'Add to Cart';
    var moneyFormat = box.getAttribute('data-money-format') || '${{amount}}';
    var shopRoot = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';

    function formatPrice(cents) {
      if (typeof cents !== 'number') return '';
      if (window.Shopify && typeof window.Shopify.formatMoney === 'function') {
        return window.Shopify.formatMoney(cents, moneyFormat);
      }
      var val = moneyFormat.indexOf('amount_no_decimals') > -1
        ? String(Math.round(cents / 100))
        : (cents / 100).toFixed(2);
      return moneyFormat
        .replace(/\{\{\s*amount_no_decimals\s*\}\}/g, val)
        .replace(/\{\{\s*amount\s*\}\}/g, val);
    }

    function getSelectedOptions() {
      return Array.from(optionGroups).map(function (group) {
        var active = group.querySelector('.product-custom__option-btn.is-selected');
        return active ? active.getAttribute('data-opt-value') : '';
      });
    }

    function findVariant(selected, changedIdx) {
      var list = product.variants || [];
      var exact = list.find(function (v) {
        return v.options.every(function (opt, i) { return selected[i] === opt; });
      });
      if (exact) return exact;

      if (typeof changedIdx === 'number' && selected[changedIdx]) {
        return list.find(function (v) { return v.options[changedIdx] === selected[changedIdx]; }) || null;
      }
      return null;
    }

    function updateImage(variant) {
      if (!heroImg || !variant || !variant.featured_image) return;
      var src = typeof variant.featured_image === 'string' ? variant.featured_image : variant.featured_image.src;
      if (!src) return;

      if (src.indexOf('//') === 0) src = 'https:' + src;
      heroImg.src = src + (src.indexOf('?') > -1 ? '&width=1000' : '?width=1000');
      if (variant.featured_image.alt) heroImg.alt = variant.featured_image.alt;

      var file = src.split('?')[0].split('/').pop();
      thumbs.forEach(function (t) {
        var tUrl = t.getAttribute('data-img-url') || '';
        t.classList.toggle('is-active', Boolean(file && tUrl.indexOf(file) > -1));
      });
    }

    function renderVariant(variant) {
      if (!variant) {
        if (priceEl) priceEl.textContent = 'Unavailable';
        if (compareEl) compareEl.classList.add('is-hidden');
        if (addBtn) addBtn.disabled = true;
        if (addLabelEl) addLabelEl.textContent = 'Unavailable';
        return;
      }

      if (selectEl) selectEl.value = String(variant.id);

      variant.options.forEach(function (val, i) {
        var label = box.querySelector('[data-opt-display="' + i + '"]');
        if (label) label.textContent = val;

        box.querySelectorAll('.product-custom__option-btn[data-opt-index="' + i + '"]').forEach(function (btn) {
          btn.classList.toggle('is-selected', btn.getAttribute('data-opt-value') === val);
        });
      });

      if (priceEl) priceEl.textContent = formatPrice(variant.price);

      var hasCompare = variant.compare_at_price && variant.compare_at_price > variant.price;
      if (compareEl) {
        compareEl.textContent = hasCompare ? formatPrice(variant.compare_at_price) : '';
        compareEl.classList.toggle('is-hidden', !hasCompare);
      }

      updateImage(variant);

      if (addBtn) {
        addBtn.setAttribute('data-variant-id', String(variant.id));
        addBtn.disabled = !variant.available;
      }
      if (addLabelEl) addLabelEl.textContent = variant.available ? defaultBtnText : 'Sold Out';
    }

    function syncCartUI(sections) {
      if (!sections) return;

      if (sections['cart-drawer']) {
        var doc = new DOMParser().parseFromString(sections['cart-drawer'], 'text/html');
        var nextDrawer = doc.querySelector('#CartDrawer');
        var currDrawer = document.querySelector('#CartDrawer');
        if (nextDrawer && currDrawer) currDrawer.innerHTML = nextDrawer.innerHTML;

        var drawerComp = document.querySelector('cart-drawer');
        if (drawerComp) drawerComp.classList.remove('is-empty');
      }

      if (sections['cart-icon-bubble']) {
        var bubbleDoc = new DOMParser().parseFromString(sections['cart-icon-bubble'], 'text/html');
        var nextBubble = bubbleDoc.querySelector('#shopify-section-cart-icon-bubble') || bubbleDoc.body.firstElementChild;
        var currBubble = document.querySelector('#cart-icon-bubble');
        if (nextBubble && currBubble) currBubble.innerHTML = nextBubble.innerHTML;
      }
    }

    optionBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-opt-index'));
        var selected = getSelectedOptions();
        selected[idx] = btn.getAttribute('data-opt-value');
        renderVariant(findVariant(selected, idx));
      });
    });

    if (selectEl) {
      selectEl.addEventListener('change', function () {
        var vid = Number(selectEl.value);
        var found = (product.variants || []).find(function (v) { return v.id === vid; });
        if (found) renderVariant(found);
      });
    }

    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        var src = thumb.getAttribute('data-img-url');
        var alt = thumb.getAttribute('data-img-alt');
        if (heroImg && src) {
          heroImg.src = src;
          if (alt) heroImg.alt = alt;
        }
        thumbs.forEach(function (item) { item.classList.toggle('is-active', item === thumb); });
      });
    });

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var variantId = Number(addBtn.getAttribute('data-variant-id'));
        var qty = qtyEl ? Math.max(1, parseInt(qtyEl.value, 10) || 1) : 1;
        if (!variantId) return;

        addBtn.disabled = true;
        if (addLabelEl) addLabelEl.textContent = 'Adding...';
        if (noticeEl) noticeEl.textContent = '';

        fetch(shopRoot + 'cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            id: variantId,
            quantity: qty,
            sections: 'cart-drawer,cart-icon-bubble',
            sections_url: window.location.pathname
          })
        })
          .then(function (res) {
            return res.json().then(function (data) {
              if (!res.ok) throw new Error(data.description || data.message || 'Could not add item');
              return data;
            });
          })
          .then(function (added) {
            syncCartUI(added.sections);
            return fetch(shopRoot + 'cart.js').then(function (r) { return r.json(); }).then(function (cart) {
              if (noticeEl) noticeEl.textContent = 'Added ' + added.title + ' (' + cart.item_count + ' in cart)';
              var drawerComp = document.querySelector('cart-drawer');
              if (drawerComp && typeof drawerComp.open === 'function') drawerComp.open();
            });
          })
          .catch(function (err) {
            if (noticeEl) noticeEl.textContent = err.message || 'Error adding to cart';
          })
          .finally(function () {
            var current = (product.variants || []).find(function (v) { return v.id === variantId; });
            var ok = current ? Boolean(current.available) : true;
            addBtn.disabled = !ok;
            if (addLabelEl) addLabelEl.textContent = ok ? defaultBtnText : 'Sold Out';
          });
      });
    }
  });
});