const renderSupplements = (() => {
  const dialog = $('supplementDialog');
  const nameInput = $('supplementName');
  const servingInput = $('supplementServing');
  const notice = $('supplementNotice');
  const undo = $('undoSupplement');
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

  function renderHistory() {
    const root = $('supplementHistory');
    root.replaceChildren();
    if (!state.supplementLog.length) root.textContent = 'No supplements logged yet.';
    const items = [...state.supplementLog].sort((a, b) =>
      b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || b.id.localeCompare(a.id));
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'entry';
      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = productText(item);
      const time = document.createElement('span');
      time.textContent = parseLocalDate(item.date).toLocaleDateString(undefined, { dateStyle: 'medium' }) +
        ' · ' + formatLocalTime(item.time);
      info.append(title, document.createElement('br'), time);
      const remove = makeButton('Delete', () => {
        if (confirm('Delete this supplement entry?')) removeEntry(item.id);
      }, 'delete');
      remove.setAttribute('aria-label', 'Delete log for ' + item.name + ' on ' + time.textContent);
      row.append(info, remove);
      root.append(row);
    }
    undo.hidden = !state.supplementLog.some(item => item.id === lastLoggedId);
  }

  function removeEntry(id) {
    state.supplementLog = state.supplementLog.filter(item => item.id !== id);
    if (lastLoggedId === id) lastLoggedId = undefined;
    notice.textContent = save(false) ? 'Supplement log entry removed.' : '';
    renderHistory();
  }
  undo.onclick = () => removeEntry(lastLoggedId);

  function logSupplement(shortcut) {
    const now = new Date();
    const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const entry = {
      id: uid(), shortcutId: shortcut.id, name: shortcut.name, serving: shortcut.serving, date: localDate(now), time
    };
    state.supplementLog.push(entry);
    lastLoggedId = entry.id;
    notice.textContent = save(false) ? 'Logged ' + productText(entry) + '.' : '';
    renderHistory();
  }

  function openEditor(shortcut) {
    editingId = shortcut?.id;
    $('supplementDialogTitle').textContent = shortcut ? 'Edit supplement' : 'Add supplement';
    nameInput.value = shortcut?.name || '';
    servingInput.value = shortcut?.serving || '';
    $('supplementFormNotice').textContent = '';
    dialog.showModal();
    nameInput.focus();
  }
  $('newSupplement').onclick = () => openEditor();

  function renderShortcuts() {
    const quick = $('supplementButtons');
    const manager = $('supplementShortcuts');
    quick.replaceChildren();
    manager.replaceChildren();
    if (!state.supplementShortcuts.length) quick.textContent = 'Add a product to log it with one tap.';
    for (const shortcut of state.supplementShortcuts) {
      const log = makeButton(shortcut.name, () => logSupplement(shortcut), 'supplement-button alt');
      log.setAttribute('aria-label', 'Log ' + productText(shortcut));
      if (shortcut.serving) {
        const serving = document.createElement('small');
        serving.textContent = shortcut.serving;
        log.append(serving);
      }
      quick.append(log);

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
        renderShortcuts();
      }, 'delete');
      remove.setAttribute('aria-label', 'Remove shortcut for ' + shortcut.name);
      actions.append(edit, remove);
      row.append(name, actions);
      manager.append(row);
    }
  }

  const productKey = name => name.trim().toLowerCase();
  $('supplementForm').onsubmit = event => {
    event.preventDefault();
    const product = { id: editingId || uid(), name: nameInput.value.trim(), serving: servingInput.value.trim() };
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
    renderShortcuts();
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
    renderShortcuts();
    if (!saved) return;
    input.value = '';
    status.textContent = 'Added ' + products.length + (products.length === 1 ? ' shortcut.' : ' shortcuts.') +
      (skipped ? ' Skipped ' + skipped + (skipped === 1 ? ' duplicate.' : ' duplicates.') : '');
  };

  return () => {
    renderShortcuts();
    renderHistory();
  };
})();
