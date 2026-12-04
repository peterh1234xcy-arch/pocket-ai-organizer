/* Pocket AI Organizer — Day 2: UI + IndexedDB store.
   No framework, no build step. The store layer never touches the DOM and
   the UI layer never touches IndexedDB directly. The on-device agent
   (agent.js, Day 3) is loaded by index.html before this file and reached
   here as window.PocketAgent. */

'use strict';

var DB_NAME = 'pocket-ai-organizer';
var DB_VERSION = 1;
var STORES = ['notes', 'tasks', 'events'];

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' +
    Math.random().toString(36).slice(2, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function todayDateString() {
  var d = new Date();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

/* ------------------------------------------------------------------ */
/* Store: promise-based IndexedDB wrapper, with an in-memory fallback  */
/* when IndexedDB is unavailable (e.g. private mode).                  */
/* ------------------------------------------------------------------ */

function createStore() {
  var memory = null; // Map<store, Map<id, value>> when IndexedDB is unusable

  function memoryStore() {
    if (!memory) {
      memory = new Map();
      STORES.forEach(function (name) { memory.set(name, new Map()); });
    }
    return memory;
  }

  var dbPromise = null;
  if (typeof indexedDB === 'undefined') {
    var mem = memoryStore();
    return {
      unavailable: true,
      memory: mem,
      ready: Promise.resolve(null),
      add: function (storeName, value) {
        mem.get(storeName).set(value.id, value);
        return Promise.resolve(value.id);
      },
      getAll: function (storeName) {
        return Promise.resolve(Array.from(mem.get(storeName).values()));
      },
      put: function (storeName, value) {
        mem.get(storeName).set(value.id, value);
        return Promise.resolve(value.id);
      },
      remove: function (storeName, id) {
        mem.get(storeName).delete(id);
        return Promise.resolve();
      }
    };
  }

  dbPromise = new Promise(function (resolve, reject) {
    var req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = function () {
      var db = req.result;
      STORES.forEach(function (name) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: 'id' });
        }
      });
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error); };
    req.onblocked = function () { reject(new Error('IndexedDB open blocked')); };
  });

  function withStore(storeName, mode, run) {
    return dbPromise.then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx;
        try {
          tx = db.transaction(storeName, mode);
        } catch (err) {
          reject(err);
          return;
        }
        var store = tx.objectStore(storeName);
        var out;
        try {
          out = run(store);
        } catch (err) {
          reject(err);
          return;
        }
        tx.oncomplete = function () { resolve(out && out.result !== undefined ? out.result : undefined); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('transaction aborted')); };
      });
    });
  }

  var api = {
    unavailable: false,
    memory: null,
    ready: dbPromise.then(
      function () { return true; },
      function (err) {
        api.unavailable = true;
        api.memory = memoryStore();
        return err;
      }
    ),

    add: function (storeName, value) {
      if (api.unavailable) {
        api.memory.get(storeName).set(value.id, value);
        return Promise.resolve(value.id);
      }
      return withStore(storeName, 'readwrite', function (s) { return s.add(value); });
    },

    getAll: function (storeName) {
      if (api.unavailable) {
        return Promise.resolve(Array.from(api.memory.get(storeName).values()));
      }
      return withStore(storeName, 'readonly', function (s) { return s.getAll(); });
    },

    put: function (storeName, value) {
      if (api.unavailable) {
        api.memory.get(storeName).set(value.id, value);
        return Promise.resolve(value.id);
      }
      return withStore(storeName, 'readwrite', function (s) { return s.put(value); });
    },

    remove: function (storeName, id) {
      if (api.unavailable) {
        api.memory.get(storeName).delete(id);
        return Promise.resolve();
      }
      return withStore(storeName, 'readwrite', function (s) { return s.delete(id); });
    }
  };

  return api;
}

/* ------------------------------------------------------------------ */
/* UI                                                                  */
/* ------------------------------------------------------------------ */

var store = createStore();

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function el(id) { return document.getElementById(id); }

function formatDate(dateStr) {
  if (!dateStr) return '';
  var parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var month = months[Number(parts[1]) - 1] || parts[1];
  return month + ' ' + Number(parts[2]) + ', ' + parts[0];
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  var parts = timeStr.split(':');
  var h = Number(parts[0]);
  var suffix = h >= 12 ? 'pm' : 'am';
  var hour12 = h % 12;
  if (hour12 === 0) hour12 = 12;
  return hour12 + ':' + parts[1] + suffix;
}

/* Sorting: tasks — incomplete first, then due date (undated last),
   then createdAt; completed tasks after, in the same order. */
function compareTasks(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  var ad = a.dueDate || '';
  var bd = b.dueDate || '';
  if (ad && bd && ad !== bd) return ad < bd ? -1 : 1;
  if (ad && !bd) return -1;
  if (!ad && bd) return 1;
  return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
}

/* Sorting: events — date, then time (untimed last), then createdAt. */
function compareEvents(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  var at = a.time || '';
  var bt = b.time || '';
  if (at && bt && at !== bt) return at < bt ? -1 : 1;
  if (at && !bt) return -1;
  if (!at && bt) return 1;
  return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
}

function renderNotes(notes) {
  var list = el('notes-list');
  el('notes-empty').hidden = notes.length !== 0;
  notes.sort(function (a, b) {
    return (b.updatedAt || '') < (a.updatedAt || '') ? -1 : 1;
  });
  list.innerHTML = notes.map(function (note) {
    return '<li class="item" data-id="' + escapeHtml(note.id) + '">' +
      '<div class="item-title">' + escapeHtml(note.title) + '</div>' +
      (note.body ? '<p class="item-body">' + escapeHtml(note.body) + '</p>' : '') +
      '<p class="item-meta">Updated ' + escapeHtml(new Date(note.updatedAt).toLocaleString()) + '</p>' +
      '<div class="item-actions">' +
      '<button type="button" class="secondary" data-action="extract-note">Extract tasks</button>' +
      '<button type="button" class="secondary" data-action="edit-note">Edit</button>' +
      '<button type="button" class="danger" data-action="delete-note">Delete</button>' +
      '</div></li>';
  }).join('');
}

function renderTasks(tasks) {
  var list = el('tasks-list');
  el('tasks-empty').hidden = tasks.length !== 0;
  tasks.sort(compareTasks);
  list.innerHTML = tasks.map(function (task) {
    return '<li class="item' + (task.done ? ' done' : '') + '" data-id="' + escapeHtml(task.id) + '">' +
      '<div class="item-title">' + escapeHtml(task.title) + '</div>' +
      '<p class="item-meta">' +
      (task.dueDate ? 'Due ' + escapeHtml(formatDate(task.dueDate)) : 'No due date') +
      (task.done ? ' &middot; Done' : '') +
      '</p>' +
      '<div class="item-actions">' +
      '<button type="button" class="secondary" data-action="toggle-task">' +
      (task.done ? 'Reopen' : 'Done') + '</button>' +
      '<button type="button" class="danger" data-action="delete-task">Delete</button>' +
      '</div></li>';
  }).join('');
}

function renderEvents(events) {
  var list = el('events-list');
  el('events-empty').hidden = events.length !== 0;
  var today = todayDateString();
  events.sort(compareEvents);
  list.innerHTML = events.map(function (event) {
    var isToday = event.date === today;
    return '<li class="item' + (isToday ? ' today' : '') + '" data-id="' + escapeHtml(event.id) + '">' +
      '<div class="item-title">' + escapeHtml(event.title) + '</div>' +
      '<p class="item-meta">' + escapeHtml(formatDate(event.date)) +
      (event.time ? ' &middot; ' + escapeHtml(formatTime(event.time)) : '') +
      (isToday ? ' &middot; Today' : '') + '</p>' +
      '<div class="item-actions">' +
      '<button type="button" class="danger" data-action="delete-event">Delete</button>' +
      '</div></li>';
  }).join('');
}

function renderAll() {
  return Promise.all([
    store.getAll('notes').then(renderNotes),
    store.getAll('tasks').then(renderTasks),
    store.getAll('events').then(renderEvents)
  ]);
}

/* Inline note editing: swap the item content for title/body inputs. */
function startEditNote(itemEl, note) {
  itemEl.classList.add('item-edit');
  itemEl.innerHTML =
    '<input type="text" data-field="title" value="' + escapeHtml(note.title) + '" maxlength="200" aria-label="Note title">' +
    '<textarea rows="3" data-field="body" aria-label="Note body">' + escapeHtml(note.body || '') + '</textarea>' +
    '<div class="item-actions">' +
    '<button type="button" data-action="save-note">Save</button>' +
    '<button type="button" class="secondary" data-action="cancel-note">Cancel</button>' +
    '</div>';
  itemEl.querySelector('[data-field="title"]').focus();
}

function setNotesStatus(text) {
  var statusEl = el('notes-status');
  statusEl.textContent = text;
  statusEl.hidden = false;
}

/* "Extract tasks" on one note: agent first (model, else rules), then
   write only tasks that are not already in the store for this note —
   re-running extraction on an unchanged note creates no duplicates
   (Requirement 6.4). Deleting a note keeps already-extracted tasks. */
function extractTasksForNote(id, button) {
  store.getAll('notes').then(function (notes) {
    var note = notes.find(function (n) { return n.id === id; });
    if (!note) return renderAll();
    if (!window.PocketAgent) {
      setNotesStatus('The on-device agent failed to load. Your data is unaffected.');
      return;
    }
    if (button) {
      button.disabled = true;
      button.textContent = 'Extracting\u2026';
    }
    return window.PocketAgent.extractTasks(note).then(function (result) {
      var label = result.source === 'model'
        ? window.PocketAgent.LABEL_MODEL : window.PocketAgent.LABEL_RULES;
      if (!result.tasks.length) {
        setNotesStatus('No tasks found in \u201c' + note.title + '\u201d. (' + label + ')');
        return renderAll();
      }
      return store.getAll('tasks').then(function (existing) {
        var fresh = result.tasks.filter(function (t) {
          return !existing.some(function (e) {
            return e.sourceNoteId === t.sourceNoteId && e.title === t.title;
          });
        });
        var chain = Promise.resolve();
        fresh.forEach(function (t) {
          chain = chain.then(function () {
            return store.add('tasks', {
              id: newId(), title: t.title, done: false,
              dueDate: t.dueDate || null, sourceNoteId: t.sourceNoteId,
              createdAt: nowIso()
            });
          });
        });
        return chain.then(function () {
          if (fresh.length === 0) {
            setNotesStatus('No new tasks \u2014 \u201c' + note.title +
              '\u201d was already extracted. (' + label + ')');
          } else {
            setNotesStatus('Extracted ' + fresh.length + ' task' +
              (fresh.length === 1 ? '' : 's') + ' from \u201c' + note.title +
              '\u201d. (' + label + ')');
          }
          return renderAll();
        });
      });
    });
  });
}

function wireEvents() {
  el('note-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var title = el('note-title').value.trim();
    var body = el('note-body').value;
    if (!title) return;
    var stamp = nowIso();
    store.add('notes', {
      id: newId(), title: title, body: body,
      createdAt: stamp, updatedAt: stamp
    }).then(function () {
      el('note-form').reset();
      return renderAll();
    });
  });

  el('task-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var title = el('task-title').value.trim();
    if (!title) return;
    store.add('tasks', {
      id: newId(), title: title, done: false,
      dueDate: el('task-due').value || null,
      sourceNoteId: null, createdAt: nowIso()
    }).then(function () {
      el('task-form').reset();
      return renderAll();
    });
  });

  el('event-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var title = el('event-title').value.trim();
    var date = el('event-date').value;
    if (!title || !date) return;
    store.add('events', {
      id: newId(), title: title, date: date,
      time: el('event-time').value || null, createdAt: nowIso()
    }).then(function () {
      el('event-form').reset();
      return renderAll();
    });
  });

  el('notes-list').addEventListener('click', function (e) {
    var button = e.target.closest('button[data-action]');
    if (!button) return;
    var itemEl = e.target.closest('.item');
    var id = itemEl && itemEl.getAttribute('data-id');
    if (!id) return;
    var action = button.getAttribute('data-action');
    if (action === 'extract-note') {
      extractTasksForNote(id, button);
    } else if (action === 'delete-note') {
      store.remove('notes', id).then(renderAll);
    } else if (action === 'edit-note') {
      store.getAll('notes').then(function (notes) {
        var note = notes.find(function (n) { return n.id === id; });
        if (note) startEditNote(itemEl, note);
      });
    } else if (action === 'save-note') {
      var title = itemEl.querySelector('[data-field="title"]').value.trim();
      var body = itemEl.querySelector('[data-field="body"]').value;
      if (!title) return;
      store.getAll('notes').then(function (notes) {
        var note = notes.find(function (n) { return n.id === id; });
        if (!note) return renderAll();
        note.title = title;
        note.body = body;
        note.updatedAt = nowIso();
        return store.put('notes', note);
      }).then(renderAll);
    } else if (action === 'cancel-note') {
      renderAll();
    }
  });

  el('tasks-list').addEventListener('click', function (e) {
    var button = e.target.closest('button[data-action]');
    if (!button) return;
    var itemEl = e.target.closest('.item');
    var id = itemEl && itemEl.getAttribute('data-id');
    if (!id) return;
    var action = button.getAttribute('data-action');
    if (action === 'delete-task') {
      store.remove('tasks', id).then(renderAll);
    } else if (action === 'toggle-task') {
      store.getAll('tasks').then(function (tasks) {
        var task = tasks.find(function (t) { return t.id === id; });
        if (!task) return renderAll();
        task.done = !task.done;
        return store.put('tasks', task);
      }).then(renderAll);
    }
  });

  el('events-list').addEventListener('click', function (e) {
    var button = e.target.closest('button[data-action]');
    if (!button) return;
    var itemEl = e.target.closest('.item');
    var id = itemEl && itemEl.getAttribute('data-id');
    if (!id || button.getAttribute('data-action') !== 'delete-event') return;
    store.remove('events', id).then(renderAll);
  });

  /* Day 3: the real briefing — overdue + today's tasks and today's
     events, composed on-device (model-first, rule fallback), always
     labeled with its source. */
  el('briefing-button').addEventListener('click', function () {
    var today = todayDateString();
    Promise.all([store.getAll('tasks'), store.getAll('events')]).then(function (results) {
      var tasks = results[0];
      var events = results[1];
      var overdue = tasks.filter(function (t) {
        return !t.done && t.dueDate && t.dueDate < today;
      });
      var dueToday = tasks.filter(function (t) {
        return !t.done && t.dueDate === today;
      });
      var todaysEvents = events.filter(function (e) { return e.date === today; });
      if (!window.PocketAgent) {
        el('briefing-text').textContent =
          'The on-device agent failed to load. Your data is unaffected.';
        el('briefing-source').hidden = true;
        return;
      }
      return window.PocketAgent.composeBriefing({
        date: today, overdue: overdue, today: dueToday, events: todaysEvents
      }).then(function (result) {
        el('briefing-text').textContent = result.text;
        el('briefing-source').textContent = result.source === 'model'
          ? window.PocketAgent.LABEL_MODEL : window.PocketAgent.LABEL_RULES;
        el('briefing-source').hidden = false;
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', function () {
  /* Service worker: cache the app shell so repeat visits load offline.
     file:// origins cannot register one; that failure is expected and
     ignored — the app still runs, just without offline reload. */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* offline reload unavailable */ });
  }
  store.ready.then(function () {
    if (store.unavailable) {
      el('db-banner').hidden = false;
    }
    wireEvents();
    return renderAll();
  });
});
