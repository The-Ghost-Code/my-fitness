const renderSupplements = (() => {
  const dialog = $('supplementDialog');
  const nameInput = $('supplementName');
  const servingInput = $('supplementServing');
  const notice = $('supplementNotice');
  const undo = $('undoSupplement');
  const dateInput = $('supplementDate');
  let currentDay = today();
  dateInput.value = currentDay;
  let editingId;
  let lastLoggedId;

  function makeButton(text, onClick, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.className = className;
    button.onclick = onClick;
    return button;
  }

  function productText(item) {
    return item.name + (item.serving ? ' · ' + item.serving : '');
  }

  function syncDay() {
    const now = today();
    if (now !== currentDay && dateInput.value === currentDay) dateInput.value = now;
    currentDay = now;
    dateInput.max = now;
    if (!validDate(dateInput.value) || dateInput.value > now) dateInput.value = now;
    $('supplementNext').disabled = dateInput.value === now;
    return dateInput.value;
  }

  function dayEntries() {
    return state.supplementLog.filter(item => item.date === dateInput.value);
  }

  function renderHistory() {
    const root = $('supplementHistory');
    root.replaceChildren();
    const items = dayEntries().sort((a, b) => b.time.localeCompare(a.time) || b.id.localeCompare(a.id));
    if (!items.length) root.textContent = 'No supplements logged for this day.';
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'entry';
      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = productText(item);
      const time = document.createElement('span');
      time.textContent = item.time ? formatLocalTime(item.time) : 'Time not recorded';
      info.append(title, document.createElement('br'), time);
      const remove = makeButton('Delete', () => {
        if (confirm('Delete this supplement entry?')) removeEntry(item.id);
      }, 'delete');
      remove.setAttribute('aria-label', 'Delete log for ' + item.name + ' on ' + time.textContent);
      row.append(info, remove);
      root.append(row);
    }
    undo.hidden = !items.some(item => item.id === lastLoggedId);
  }

  function removeEntry(id) {
    state.supplementLog = state.supplementLog.filter(item => item.id !== id);
    if (lastLoggedId === id) lastLoggedId = undefined;
    notice.textContent = save(false) ? 'Supplement log entry removed.' : '';
    renderDay();
  }
  undo.onclick = () => removeEntry(lastLoggedId);

  function logSupplement(shortcut) {
    const date = syncDay();
    const now = new Date();
    const time = date === currentDay ? localTime(now) : '';
    const entry = {
      id: uid(), shortcutId: shortcut.id, name: shortcut.name, serving: shortcut.serving, date, time
    };
    state.supplementLog.push(entry);
    lastLoggedId = entry.id;
    notice.textContent = save(false) ? 'Logged ' + productText(entry) + '.' : '';
    renderDay();
  }

  function openEditor(shortcut) {
    editingId = shortcut?.id;
    $('supplementDialogTitle').textContent = shortcut ? 'Edit supplement' : 'Add supplement';
    nameInput.value = shortcut?.name || '';
    servingInput.value = shortcut?.serving || '';
    $('supplementReminderOne').value = shortcut?.reminders?.[0] || '';
    $('supplementReminderTwo').value = shortcut?.reminders?.[1] || '';
    $('supplementTimingNote').replaceChildren();
    const catalogItem = shortcut && catalogMatch(shortcut.name);
    if (catalogItem) showTiming($('supplementTimingNote'), catalogItem);
    $('supplementFormNotice').textContent = '';
    dialog.showModal();
    nameInput.focus();
  }
  $('newSupplement').onclick = () => openEditor();

  function renderQuick() {
    const quick = $('supplementButtons');
    quick.replaceChildren();
    if (!state.supplementShortcuts.length) quick.textContent = 'Add a product or choose from the product library.';
    const entries = dayEntries();
    for (const shortcut of state.supplementShortcuts) {
      const taken = entries.filter(entry => entry.shortcutId === shortcut.id);
      const row = document.createElement('div');
      row.className = 'supplement-row';
      const info = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = shortcut.name;
      info.append(name);
      if (shortcut.serving) {
        const serving = document.createElement('small');
        serving.textContent = shortcut.serving;
        info.append(serving);
      }
      const minus = makeButton('−', () => {
        if (syncDay() !== taken.at(-1)?.date) {
          renderDay();
          return;
        }
        removeEntry(taken.at(-1).id);
        focusControl(shortcut.id, 'minus');
      }, 'alt');
      minus.disabled = !taken.length;
      minus.setAttribute('aria-label', 'Remove one ' + shortcut.name + ' on this day');
      minus.dataset.action = 'minus';
      const count = document.createElement('span');
      count.className = 'supplement-count';
      count.textContent = String(taken.length);
      count.setAttribute('aria-label', taken.length + ' logged');
      const plus = makeButton('+', () => {
        logSupplement(shortcut);
        focusControl(shortcut.id, 'plus');
      }, '');
      plus.setAttribute('aria-label', 'Log ' + productText(shortcut));
      plus.dataset.action = 'plus';
      row.dataset.shortcutId = shortcut.id;
      row.append(info, minus, count, plus);
      quick.append(row);
    }
  }

  function focusControl(id, action) {
    const row = [...$('supplementButtons').children].find(item => item.dataset.shortcutId === id);
    (row?.querySelector('[data-action="' + action + '"]:enabled') || row?.querySelector('[data-action="plus"]'))
      ?.focus({ preventScroll: true });
  }

  function renderShortcuts() {
    const manager = $('supplementShortcuts');
    manager.replaceChildren();
    for (const shortcut of state.supplementShortcuts) {
      const row = document.createElement('div');
      row.className = 'exercise-card';
      const name = document.createElement('strong');
      name.textContent = productText(shortcut);
      const actions = document.createElement('div');
      actions.className = 'exercise-actions';
      const edit = makeButton('Edit', () => openEditor(shortcut), 'alt');
      edit.setAttribute('aria-label', 'Edit ' + shortcut.name);
      const remove = makeButton('Remove shortcut', () => {
        if (!confirm('Remove the shortcut for ' + shortcut.name + '? Its log history will stay.')) return;
        state.supplementShortcuts = state.supplementShortcuts.filter(item => item.id !== shortcut.id);
        notice.textContent = save(false) ? 'Shortcut removed.' : '';
        render();
      }, 'delete');
      remove.setAttribute('aria-label', 'Remove shortcut for ' + shortcut.name);
      actions.append(edit, remove);
      row.append(name, actions);
      if (shortcut.reminders?.length) {
        const times = document.createElement('p');
        times.textContent = 'Reminder: ' + shortcut.reminders.map(formatLocalTime).join(' and ');
        row.insertBefore(times, actions);
      }
      manager.append(row);
    }
  }

  const productKey = name => name.trim().toLowerCase();
  function catalogMatch(name) {
    return supplementCatalog.find(product =>
      [product.name, ...(product.aliases || [])].some(alias => productKey(alias) === productKey(name)));
  }

  function showTiming(root, product) {
    const timing = document.createElement('p');
    timing.textContent = product.timing;
    root.append(timing);
    if (product.source) {
      const source = document.createElement('a');
      source.href = product.source;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'Product source';
      root.append(source);
    }
  }

  function addCatalogProducts(products) {
    const known = new Set(state.supplementShortcuts.map(shortcut => catalogMatch(shortcut.name)));
    const additions = products.filter(product => !known.has(product))
      .map(product => ({ id: uid(), name: product.name, serving: '' }));
    state.supplementShortcuts.push(...additions);
    const saved = !additions.length || save(false);
    render();
    if (saved) $('supplementCatalogNotice').textContent = additions.length ?
      'Added ' + additions.length + (additions.length === 1 ? ' product.' : ' products.') :
      'These products already have shortcuts.';
  }

  $('addSupplementCatalog').onclick = () => addCatalogProducts(supplementCatalog);
  for (const product of supplementCatalog) {
    const card = document.createElement('div');
    card.className = 'exercise-card';
    const title = document.createElement('strong');
    title.textContent = product.name;
    card.append(title);
    showTiming(card, product);
    const add = makeButton('Add shortcut', () => addCatalogProducts([product]), 'alt wide');
    add.setAttribute('aria-label', 'Add shortcut for ' + product.name);
    card.append(add);
    $('supplementCatalog').append(card);
  }

  $('supplementForm').onsubmit = event => {
    event.preventDefault();
    const product = { id: editingId || uid(), name: nameInput.value.trim(), serving: servingInput.value.trim() };
    const times = [$('supplementReminderOne').value, $('supplementReminderTwo').value].filter(validTime);
    if (times.length) product.reminders = [...new Set(times)].sort();
    if (!validSupplementProduct(product)) {
      $('supplementFormNotice').textContent = 'Enter a product name.';
      nameInput.focus();
      return;
    }
    if (state.supplementShortcuts.some(item => item.id !== editingId && productKey(item.name) === productKey(product.name))) {
      $('supplementFormNotice').textContent = 'A shortcut with this name already exists.';
      return;
    }
    const index = state.supplementShortcuts.findIndex(item => item.id === editingId);
    if (index < 0) state.supplementShortcuts.push(product);
    else state.supplementShortcuts[index] = product;
    notice.textContent = save(false) ? 'Saved ' + product.name + '.' : '';
    dialog.close();
    render();
    $('newSupplement').focus();
  };

  $('supplementListForm').onsubmit = event => {
    event.preventDefault();
    const input = $('supplementList');
    const status = $('supplementListNotice');
    const existing = new Set(state.supplementShortcuts.map(item => productKey(item.name)));
    const products = [];
    let skipped = 0;
    for (const line of input.value.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const [name, ...servingParts] = line.split('|');
      const product = { id: uid(), name: name.trim(), serving: servingParts.join('|').trim() };
      if (!validSupplementProduct(product)) {
        status.textContent = 'Check the list. Each line needs a name up to 100 characters and a serving up to 60 characters.';
        return;
      }
      const key = productKey(product.name);
      if (existing.has(key)) {
        skipped++;
        continue;
      }
      existing.add(key);
      products.push(product);
    }
    if (!products.length) {
      status.textContent = skipped ? 'Those products already have shortcuts.' : 'Enter at least one product name.';
      return;
    }
    state.supplementShortcuts.push(...products);
    const saved = save(false);
    render();
    if (!saved) return;
    input.value = '';
    status.textContent = 'Added ' + products.length + (products.length === 1 ? ' shortcut.' : ' shortcuts.') +
      (skipped ? ' Skipped ' + skipped + (skipped === 1 ? ' duplicate.' : ' duplicates.') : '');
  };

  function renderProtein() {
    const entries = state.proteinLog.filter(item => item.date === dateInput.value);
    const grams = entries.reduce((sum, item) => sum + item.grams, 0);
    $('proteinTotal').textContent = fmt(grams) + ' g' + (state.proteinGoal ? ' / ' + state.proteinGoal + ' g' : '');
    const history = $('proteinHistory');
    history.replaceChildren();
    for (const item of [...entries].reverse()) {
      const row = document.createElement('div');
      row.className = 'entry';
      const title = document.createElement('strong');
      title.textContent = item.name + ' · ' + fmt(item.grams) + ' g';
      const remove = makeButton('Delete', () => {
        if (!confirm('Delete this protein entry?')) return;
        state.proteinLog = state.proteinLog.filter(entry => entry.id !== item.id);
        $('proteinNotice').textContent = save(false) ? 'Protein entry removed.' : '';
        renderProtein();
      }, 'delete');
      remove.setAttribute('aria-label', 'Delete protein entry for ' + item.name);
      row.append(title, remove);
      history.append(row);
    }
  }

  $('proteinForm').onsubmit = event => {
    event.preventDefault();
    const name = $('proteinFood').value.trim();
    const grams = Number($('proteinGrams').value);
    if (!name || !(grams > 0 && grams <= 500)) return;
    state.proteinLog.push({ id: uid(), date: syncDay(), name, grams });
    $('proteinNotice').textContent = save(false) ? 'Logged ' + fmt(grams) + ' g of protein.' : '';
    event.target.reset();
    renderDay();
  };
  $('proteinGoalForm').onsubmit = event => {
    event.preventDefault();
    const goal = Number($('proteinGoal').value);
    if (goal) state.proteinGoal = goal;
    else delete state.proteinGoal;
    $('proteinNotice').textContent = save(false) ? 'Protein goal saved.' : '';
    renderProtein();
  };

  function renderDay() {
    syncDay();
    renderQuick();
    renderHistory();
    renderProtein();
    renderReminders();
  }

  dateInput.onchange = renderDay;
  for (const [id, offset] of [['supplementPrev', -1], ['supplementNext', 1]]) {
    $(id).onclick = () => {
      const date = parseLocalDate(syncDay());
      date.setDate(date.getDate() + offset);
      dateInput.value = localDate(date);
      notice.textContent = '';
      renderDay();
    };
  }

  function render() {
    renderShortcuts();
    $('proteinGoal').value = state.proteinGoal || '';
    $('downloadSupplementAlerts').disabled = !state.supplementShortcuts.some(item => item.reminders?.length);
    renderDay();
  }
  return render;
})();
