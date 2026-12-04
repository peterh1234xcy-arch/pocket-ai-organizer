/* Pocket AI Organizer — Day 3: on-device agent.
   Model-first (WebLLM, lazy-loaded on first use) with a rule-based
   fallback. Every agent output carries a source — 'model' or 'rules' —
   and the UI labels it honestly. No note, task, or event text is ever
   sent to a server; the only network traffic is the one-time
   model-weight download from Hugging Face when the model is first
   loaded. */

'use strict';

var MODEL_ID = 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
var WEBLLM_CDN = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm';

var LABEL_MODEL = 'On-device model';
var LABEL_RULES = 'Rule-based summary \u2014 on-device model not loaded';

var engine = null;
var enginePromise = null;
var engineFailed = false;

/* file:// origins cannot download the model (WebLLM needs an HTTP(S)
   origin), so the model path is unavailable there by design. */
function modelDownloadPossible() {
  return typeof location !== 'undefined' && location.protocol !== 'file:';
}

function setModelStatus(text) {
  var statusEl = (typeof document !== 'undefined')
    ? document.getElementById('model-status') : null;
  if (statusEl) statusEl.textContent = text;
}

function initModelStatus() {
  if (!modelDownloadPossible()) {
    setModelStatus('Model: unavailable (open via http/https to load)');
  }
}

/* Lazy engine load: never runs at page load, only on the first
   extraction or briefing request. Resolves to the engine, or null when
   the model cannot load (offline, file://, download failure). */
function ensureEngine() {
  if (engine) return Promise.resolve(engine);
  if (!modelDownloadPossible()) return Promise.resolve(null);
  if (engineFailed) return Promise.resolve(null);
  if (enginePromise) return enginePromise;
  setModelStatus('Model: loading\u2026');
  enginePromise = import(WEBLLM_CDN).then(function (webllm) {
    return webllm.CreateMLCEngine(MODEL_ID, {
      initProgressCallback: function (report) {
        setModelStatus('Model: loading\u2026 ' +
          Math.round((report.progress || 0) * 100) + '%');
      }
    });
  }).then(function (created) {
    engine = created;
    enginePromise = null;
    setModelStatus('Model: loaded');
    return engine;
  }).catch(function () {
    enginePromise = null;
    engineFailed = true;
    setModelStatus('Model: unavailable');
    return null;
  });
  return enginePromise;
}

/* ------------------------------------------------------------------ */
/* Rule-based task extractor (deterministic, offline, no model)        */
/* ------------------------------------------------------------------ */

var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
var WEEKDAYS = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6 };

function isoOfDate(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function addDays(d, n) {
  var c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

/* Find a date phrase in text; returns { date, phrase } or null. */
function findDatePhrase(text) {
  var m;
  m = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (m) return { date: m[1] + '-' + m[2] + '-' + m[3], phrase: m[0] };
  m = text.match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (m) {
    var now = new Date();
    var d = new Date(now.getFullYear(),
      MONTHS[m[1].slice(0, 3).toLowerCase()], Number(m[2]));
    if (isoOfDate(d) < isoOfDate(now)) d.setFullYear(d.getFullYear() + 1);
    return { date: isoOfDate(d), phrase: m[0] };
  }
  m = text.match(/\btomorrow\b/i);
  if (m) return { date: isoOfDate(addDays(new Date(), 1)), phrase: m[0] };
  m = text.match(/\b(?:by|before|on)\s+(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/i);
  if (m) {
    var today = new Date();
    var target = WEEKDAYS[m[1].toLowerCase()];
    var delta = (target - today.getDay() + 7) % 7;
    if (delta === 0) delta = 7;
    return { date: isoOfDate(addDays(today, delta)), phrase: m[0] };
  }
  return null;
}

function cleanTitle(text) {
  return String(text).replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
}

function extractTasksFromRules(note) {
  var body = note.body || '';
  var out = [];
  var seen = {};
  function push(rawTitle) {
    var title = rawTitle;
    var dueDate = null;
    var found = findDatePhrase(title);
    if (found) {
      dueDate = found.date;
      title = title.replace(found.phrase, '');
      title = title.replace(/\b(by|before|on)\s*$/i, '');
    }
    title = cleanTitle(title);
    if (!title) return;
    var key = title.toLowerCase() + '|' + note.id;
    if (seen[key]) return;
    seen[key] = true;
    out.push({ title: title, dueDate: dueDate, sourceNoteId: note.id });
  }
  body.split('\n').forEach(function (rawLine) {
    var line = rawLine.trim();
    if (!line) return;
    var m;
    if (/^-\s*\[[xX]\]\s+/.test(line)) return; /* already done */
    if ((m = line.match(/^-\s*\[\s\]\s+(.*)$/))) { push(m[1]); return; }
    if ((m = line.match(/^-\s+(.*)$/))) { push(m[1]); return; }
    if ((m = line.match(/^TODO:\s*(.*)$/i))) { push(m[1]); return; }
    if ((m = line.match(/^TODO\s+(.*)$/i))) { push(m[1]); return; }
    /* Dated phrase + verb-ish line: a date plus at least three words. */
    if (findDatePhrase(line) && line.split(/\s+/).length >= 3) push(line);
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Model path                                                          */
/* ------------------------------------------------------------------ */

function modelReplyText(reply) {
  var content = reply && reply.choices && reply.choices[0] &&
    reply.choices[0].message ? reply.choices[0].message.content : '';
  return String(content || '').trim();
}

function extractTasksFromModel(note) {
  return ensureEngine().then(function (eng) {
    if (!eng) throw new Error('model not available');
    var prompt = 'Extract the action items from this note. Reply with a ' +
      'JSON array only, like [{"title":"Buy milk","dueDate":"2026-12-03"}]. ' +
      'Use null for dueDate when no date is given. If there are no action ' +
      'items, reply [].\n\nNote:\n' + (note.body || '');
    return eng.chat.completions.create({
      messages: [
        { role: 'system', content: 'You extract action items. Reply with JSON only.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0
    });
  }).then(function (reply) {
    var text = modelReplyText(reply);
    var start = text.indexOf('[');
    var end = text.lastIndexOf(']');
    if (start < 0 || end <= start) throw new Error('model reply had no JSON array');
    var parsed = JSON.parse(text.slice(start, end + 1));
    if (!Array.isArray(parsed)) throw new Error('model reply was not an array');
    var out = [];
    var seen = {};
    parsed.forEach(function (item) {
      if (!item || typeof item.title !== 'string') return;
      var title = cleanTitle(item.title);
      if (!title) return;
      var key = title.toLowerCase() + '|' + note.id;
      if (seen[key]) return;
      seen[key] = true;
      out.push({
        title: title,
        dueDate: (typeof item.dueDate === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)) ? item.dueDate : null,
        sourceNoteId: note.id
      });
    });
    return out;
  });
}

/* Model-first, rule fallback on any failure (no engine, download
   failure, unparseable reply). The returned source says which path
   actually produced the tasks. */
function extractTasks(note) {
  return extractTasksFromModel(note).then(function (tasks) {
    return { tasks: tasks, source: 'model' };
  }).catch(function () {
    return { tasks: extractTasksFromRules(note), source: 'rules' };
  });
}

/* ------------------------------------------------------------------ */
/* Daily briefing                                                      */
/* ------------------------------------------------------------------ */

/* input: { date, overdue: [task], today: [task], events: [event] } */
function composeBriefingFromRules(input) {
  var overdue = input.overdue || [];
  var today = input.today || [];
  var events = input.events || [];
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  var lines = ['Today, ' + (input.date || '') + ': ' +
    plural(overdue.length, 'overdue task') + ', ' +
    plural(today.length, 'task') + ' due today, ' +
    plural(events.length, 'event') + '.'];
  if (overdue.length) {
    lines.push('Overdue: ' + overdue.map(function (t) {
      return t.title + (t.dueDate ? ' (due ' + t.dueDate + ')' : '');
    }).join('; ') + '.');
  }
  if (today.length) {
    lines.push('Due today: ' + today.map(function (t) {
      return t.title;
    }).join('; ') + '.');
  }
  if (events.length) {
    lines.push('Today: ' + events.map(function (e) {
      return e.title + (e.time ? ' at ' + e.time : '');
    }).join('; ') + '.');
  }
  if (!overdue.length && !today.length && !events.length) {
    lines.push('Nothing due today and no events scheduled.');
  }
  return lines.join(' ');
}

function composeBriefingFromModel(input) {
  return ensureEngine().then(function (eng) {
    if (!eng) throw new Error('model not available');
    function fmt(list, withDue) {
      if (!list.length) return '(none)';
      return list.map(function (t) {
        return '- ' + t.title + ((withDue && t.dueDate) ? ' (due ' + t.dueDate + ')' : '');
      }).join('\n');
    }
    var prompt = 'Summarize the user\'s day in 2-4 short sentences, plain ' +
      'language. Mention overdue tasks first, then tasks due today, then ' +
      'today\'s events. Do not invent items.\n\n' +
      'Overdue tasks:\n' + fmt(input.overdue || [], true) + '\n\n' +
      'Tasks due today:\n' + fmt(input.today || [], true) + '\n\n' +
      'Events today:\n' + ((input.events || []).length
        ? (input.events || []).map(function (e) {
            return '- ' + e.title + (e.time ? ' at ' + e.time : '');
          }).join('\n')
        : '(none)');
    return eng.chat.completions.create({
      messages: [
        { role: 'system', content: 'You summarize the user\'s day briefly and accurately.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0
    });
  }).then(function (reply) {
    var text = modelReplyText(reply);
    if (!text) throw new Error('empty model reply');
    return text;
  });
}

function composeBriefing(input) {
  return composeBriefingFromModel(input).then(function (text) {
    return { text: text, source: 'model' };
  }).catch(function () {
    return { text: composeBriefingFromRules(input), source: 'rules' };
  });
}

/* ------------------------------------------------------------------ */
/* Public surface                                                      */
/* ------------------------------------------------------------------ */

window.PocketAgent = {
  MODEL_ID: MODEL_ID,
  LABEL_MODEL: LABEL_MODEL,
  LABEL_RULES: LABEL_RULES,
  extractTasks: extractTasks,
  composeBriefing: composeBriefing,
  ensureEngine: ensureEngine,
  /* Test seam: lets the headless checks exercise the model-labeled path
     without downloading ~1 GB of weights. Not part of the app UI. */
  _test: {
    setEngine: function (fake) {
      engine = fake;
      engineFailed = false;
      setModelStatus('Model: loaded');
    },
    resetEngine: function () {
      engine = null;
      engineFailed = false;
      setModelStatus('Model: not loaded');
    }
  }
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initModelStatus);
  } else {
    initModelStatus();
  }
}
