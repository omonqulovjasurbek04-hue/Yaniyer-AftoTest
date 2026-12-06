import { useEffect, useMemo, useRef, useState } from 'react';
import { request } from '../lib/api.js';
import { APP } from '../lib/config.js';
import { imgSrc } from '../lib/questions.js';

const PAGE_SIZE = 15;
const clone = (value) => JSON.parse(JSON.stringify(value));

function isQuestionBank(value) {
  return value
    && Number.isSafeInteger(Number(value.ver))
    && Array.isArray(value.topics)
    && value.topics.every((topic) => Array.isArray(topic) && topic.length === 3)
    && Array.isArray(value.q)
    && value.q.length > 0
    && value.q.every((question) => Array.isArray(question) && question.length === 10);
}

function questionForm(row, topics) {
  return {
    id: row?.[0] ?? '',
    ticket: String(row?.[1] ?? 1),
    number: String(row?.[2] ?? 1),
    text: row?.[3] ?? '',
    options: (row?.[4] ?? ['', '']).join('\n'),
    correctIndex: String(row?.[5] ?? 0),
    image: row?.[6] && row[6] !== 0 ? String(row[6]) : '',
    topic: row?.[7] ?? topics[0]?.[0] ?? '',
    explanation: row?.[8] && row[8] !== 0 ? String(row[8]) : '',
  };
}

function QuestionBankEditor() {
  const [original, setOriginal] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('questions');
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef(null);
  const [newTopic, setNewTopic] = useState({ key: '', uz: '', ru: '' });

  const reload = async () => {
    setLoading(true);
    setLoadError('');
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${APP.contentBase}questions.json?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include',
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`Savollar bankini yuklab bo‘lmadi (${response.status}).`);
      const bank = await response.json();
      if (!isQuestionBank(bank)) throw new Error('Server qaytargan savollar banki yaroqsiz.');
      setOriginal(bank);
      setDraft(clone(bank));
    } catch (loadFailure) {
      setLoadError(loadFailure.message || 'Savollar bankini yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void reload(); }, []);

  const dirty = Boolean(original && draft && (
    JSON.stringify(original.topics) !== JSON.stringify(draft.topics)
    || JSON.stringify(original.q) !== JSON.stringify(draft.q)
  ));
  const topicNames = useMemo(
    () => Object.fromEntries((draft?.topics ?? []).map(([key, uz, ru]) => [key, `${uz} / ${ru}`])),
    [draft]
  );
  const filteredQuestions = useMemo(() => {
    if (!draft) return [];
    const needle = query.trim().toLocaleLowerCase();
    return draft.q
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => !topicFilter || row[7] === topicFilter)
      .filter(({ row }) => !needle || [
        row[0], row[1], row[2], row[3], topicNames[row[7]], ...row[4],
      ].some((part) => String(part ?? '').toLocaleLowerCase().includes(needle)));
  }, [draft, query, topicFilter, topicNames]);
  const pages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const visibleQuestions = filteredQuestions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const save = async () => {
    if (!draft || !original || !dirty) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await request('/admin/avtotest/question-bank', 'PUT', {
        expectedVersion: original.ver,
        topics: draft.topics,
        q: draft.q,
      });
      setOriginal(saved);
      setDraft(clone(saved));
      setNotice('O‘zgarishlar bazaga saqlandi. Frontendda ko‘rish uchun qayta yuklang.');
    } catch (saveFailure) {
      setError(saveFailure.message || 'O‘zgarishlarni saqlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const updateTopic = (key, column, value) => {
    setDraft((current) => ({
      ...current,
      topics: current.topics.map((topic) => topic[0] === key
        ? topic.map((field, index) => index === column ? value : field)
        : topic),
    }));
    setNotice('');
  };

  const addTopic = (event) => {
    event.preventDefault();
    const topic = [newTopic.key.trim(), newTopic.uz.trim(), newTopic.ru.trim()];
    if (!/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/.test(topic[0])) {
      setError('Mavzu kaliti faqat kichik lotin harflari, raqam, tire yoki pastki chiziqdan iborat bo‘lsin.');
      return;
    }
    if (!topic[1] || !topic[2]) {
      setError('Mavzu nomini o‘zbek va rus tillarida kiriting.');
      return;
    }
    if (draft.topics.some(([key]) => key === topic[0])) {
      setError('Bu mavzu kaliti allaqachon mavjud.');
      return;
    }
    setDraft((current) => ({ ...current, topics: [...current.topics, topic] }));
    setNewTopic({ key: '', uz: '', ru: '' });
    setError('');
    setNotice('');
  };

  const removeTopic = (key) => {
    const usageCount = draft.q.filter((row) => row[7] === key).length;
    if (usageCount) {
      setError(`Bu mavzuda ${usageCount} ta savol bor. Avval savollarni boshqa mavzuga o‘tkazing.`);
      return;
    }
    if (draft.topics.length <= 1) {
      setError('Kamida bitta mavzu qolishi kerak.');
      return;
    }
    setDraft((current) => ({ ...current, topics: current.topics.filter(([topicKey]) => topicKey !== key) }));
    if (topicFilter === key) setTopicFilter('');
    setError('');
    setNotice('');
  };

  const openNewQuestion = () => {
    const ticket = 1;
    const number = Math.max(0, ...draft.q.filter((row) => row[1] === ticket).map((row) => row[2])) + 1;
    setEdit({ mode: 'new', form: questionForm([null, ticket, number, '', ['', ''], 0, 0, draft.topics[0]?.[0], 0, ''], draft.topics) });
    setError('');
  };

  const openEditQuestion = (row) => {
    setEdit({ mode: 'edit', original: row, form: questionForm(row, draft.topics) });
    setError('');
  };

  const saveQuestion = (event) => {
    event.preventDefault();
    const form = edit.form;
    const options = form.options.split(/\r?\n/).map((option) => option.trim()).filter(Boolean);
    const ticket = Number(form.ticket);
    const number = Number(form.number);
    const correctIndex = Number(form.correctIndex);
    if (!Number.isInteger(ticket) || ticket < 1 || ticket > 999 || !Number.isInteger(number) || number < 1) {
      setError('Bilet va savol raqamini to‘g‘ri kiriting.');
      return;
    }
    if (!form.text.trim() || options.length < 2) {
      setError('Savol matni va kamida ikkita javob variantini kiriting.');
      return;
    }
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      setError('To‘g‘ri javob variantini tanlang.');
      return;
    }
    if (!draft.topics.some(([key]) => key === form.topic)) {
      setError('Savol uchun mavjud mavzuni tanlang.');
      return;
    }
    const id = edit.mode === 'new' ? `${ticket}-${number}` : edit.original[0];
    if (draft.q.some((row) => row[0] === id && row[0] !== edit.original?.[0])) {
      setError(`Savol ID "${id}" allaqachon ishlatilgan. Boshqa bilet yoki savol raqamini tanlang.`);
      return;
    }
    const old = edit.original;
    const nextRow = [
      id, ticket, number, form.text.trim(), options, correctIndex,
      form.image.trim() || 0, form.topic, form.explanation.trim() || 0, old?.[9] ?? '',
    ];
    setDraft((current) => ({
      ...current,
      q: (edit.mode === 'new'
        ? [...current.q, nextRow]
        : current.q.map((row) => row[0] === old[0] ? nextRow : row))
        .sort((a, b) => a[1] - b[1] || a[2] - b[2]),
    }));
    setEdit(null);
    setPage(1);
    setError('');
    setNotice('');
  };

  const deleteQuestion = (row) => {
    if (!window.confirm(`"${row[3]}" savolini o‘zgarishlar loyihasidan olib tashlaysizmi?`)) return;
    const remaining = draft.q.filter((item) => item[0] !== row[0]);
    setDraft((current) => ({ ...current, q: remaining }));
    setPage((current) => Math.min(current, Math.max(1, Math.ceil(remaining.filter((item) => !topicFilter || item[7] === topicFilter).length / PAGE_SIZE))));
    setError('');
    setNotice('');
  };

  const uploadQuestionImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !edit) return;
    setUploadingImage(true);
    setError('');
    try {
      const folder = `tests/${edit.form.topic || 'general'}`;
      const uploaded = await request(
        `/admin/cms/images?folder=${encodeURIComponent(folder)}&filename=${encodeURIComponent(file.name)}`,
        'PUT',
        file,
      );
      setEdit((current) => current ? { ...current, form: { ...current.form, image: uploaded.path } } : current);
    } catch (uploadFailure) {
      setError(uploadFailure.message || 'Rasmni yuklashda xatolik.');
    } finally {
      setUploadingImage(false);
    }
  };

  if (loading) return <div className="aqb-state"><span className="ap-login-spinner" /><p>Savollar bazasi yuklanmoqda...</p></div>;
  if (loadError) {
    return <div className="aqb-state aqb-state-error"><h2>Kontentni yuklab bo‘lmadi</h2><p>{loadError}</p><button className="aqb-button aqb-button-primary" onClick={() => void reload()}>Qayta urinish</button></div>;
  }
  if (!draft || !original) return null;

  return (
    <section className="aqb-editor">
      <div className="aqb-heading">
        <div><h1>Mavzular va testlar</h1><p>O‘zgarishlar backend bazasiga saqlanadi va ommaviy frontend kontentiga uzatiladi.</p></div>
        <div className="aqb-save-actions">
          {dirty && <button className="aqb-button" onClick={() => { setDraft(clone(original)); setEdit(null); setError(''); setNotice(''); }}>Bekor qilish</button>}
          <button className="aqb-button aqb-button-primary" onClick={() => void save()} disabled={!dirty || saving}>
            {saving ? 'Saqlanmoqda...' : dirty ? 'O‘zgarishlarni saqlash' : 'Saqlangan'}
          </button>
        </div>
      </div>

      <div className="aqb-stats">
        <div><span>Mavzular</span><strong>{draft.topics.length}</strong></div>
        <div><span>Test savollari</span><strong>{draft.q.length.toLocaleString('uz-UZ')}</strong></div>
        <div><span>Holati</span><strong className={dirty ? 'aqb-dirty' : ''}>{dirty ? 'Saqlanmagan' : 'Saqlangan'}</strong></div>
      </div>

      {error && <div className="aqb-alert aqb-alert-error" role="alert">{error}</div>}
      {notice && <div className="aqb-alert aqb-alert-success" role="status">{notice} <a href="/home">Frontendni yangilab ko‘rish <span aria-hidden="true">→</span></a></div>}

      <div className="aqb-tabs" role="tablist" aria-label="Kontent turi">
        <button role="tab" aria-selected={tab === 'questions'} className={tab === 'questions' ? 'aqb-tab-active' : ''} onClick={() => { setTab('questions'); setEdit(null); }}>Test savollari</button>
        <button role="tab" aria-selected={tab === 'topics'} className={tab === 'topics' ? 'aqb-tab-active' : ''} onClick={() => { setTab('topics'); setEdit(null); }}>Mavzular</button>
      </div>

      {tab === 'topics' ? (
        <div className="aqb-panel">
          <div className="aqb-panel-heading"><div><h2>Mavzu ro‘yxati</h2><p>Mavzu kalitlari testlar bilan bog‘langan, shuning uchun kalit o‘zgarmaydi.</p></div></div>
          <form className="aqb-topic-add" onSubmit={addTopic}>
            <label><span>Kalit</span><input value={newTopic.key} onChange={(event) => setNewTopic({ ...newTopic, key: event.target.value })} placeholder="masalan: belgilar" required /></label>
            <label><span>O‘zbekcha nomi</span><input value={newTopic.uz} onChange={(event) => setNewTopic({ ...newTopic, uz: event.target.value })} placeholder="Yo‘l belgilari" required /></label>
            <label><span>Ruscha nomi</span><input value={newTopic.ru} onChange={(event) => setNewTopic({ ...newTopic, ru: event.target.value })} placeholder="Дорожные знаки" required /></label>
            <button type="submit" className="aqb-button aqb-button-primary">Mavzu qo‘shish</button>
          </form>
          <div className="aqb-topic-list">
            {draft.topics.map(([key, uz, ru]) => {
              const count = draft.q.filter((row) => row[7] === key).length;
              return (
                <div className="aqb-topic-row" key={key}>
                  <span className="aqb-topic-key">{key}</span>
                  <label><span>O‘zbekcha</span><input value={uz} onChange={(event) => updateTopic(key, 1, event.target.value)} /></label>
                  <label><span>Русский</span><input value={ru} onChange={(event) => updateTopic(key, 2, event.target.value)} /></label>
                  <span className="aqb-topic-count">{count} ta savol</span>
                  <button type="button" className="aqb-icon-button aqb-danger" title={count ? 'Avval mavzuga biriktirilgan savollarni ko‘chiring' : draft.topics.length <= 1 ? 'Kamida bitta mavzu qolishi kerak' : 'Mavzuni olib tashlash'} disabled={count > 0 || draft.topics.length <= 1} onClick={() => removeTopic(key)} aria-label={`${key} mavzusini olib tashlash`}>×</button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="aqb-panel">
          <div className="aqb-panel-heading aqb-question-heading">
            <div><h2>Savollar banki</h2><p>{filteredQuestions.length.toLocaleString('uz-UZ')} ta savol ko‘rsatilmoqda</p></div>
            <button className="aqb-button aqb-button-primary" onClick={openNewQuestion}>+ Yangi savol</button>
          </div>
          <div className="aqb-filters">
            <label className="aqb-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Savol yoki javobdan qidirish" aria-label="Savollarni qidirish" /></label>
            <label className="aqb-select-label"><span>Mavzu</span><select value={topicFilter} onChange={(event) => { setTopicFilter(event.target.value); setPage(1); }}><option value="">Barcha mavzular</option>{draft.topics.map(([key, uz]) => <option value={key} key={key}>{uz}</option>)}</select></label>
          </div>
          {edit && (
            <form className="aqb-question-form" onSubmit={saveQuestion}>
              <div className="aqb-form-heading"><h3>{edit.mode === 'new' ? 'Yangi test savoli' : `Savolni tahrirlash · ${edit.original[0]}`}</h3><button type="button" className="aqb-icon-button" onClick={() => setEdit(null)} aria-label="Tahrirlashni yopish">×</button></div>
              <div className="aqb-form-grid">
                <label><span>Bilet</span><input type="number" min="1" max="999" value={edit.form.ticket} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, ticket: event.target.value } })} required /></label>
                <label><span>Savol raqami</span><input type="number" min="1" value={edit.form.number} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, number: event.target.value } })} required /></label>
                <label className="aqb-form-topic"><span>Mavzu</span><select value={edit.form.topic} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, topic: event.target.value } })}>{draft.topics.map(([key, uz]) => <option value={key} key={key}>{uz}</option>)}</select></label>
                <label className="aqb-form-wide"><span>Savol matni</span><textarea rows="3" value={edit.form.text} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, text: event.target.value } })} required /></label>
                <label className="aqb-form-wide"><span>Javob variantlari · har birini yangi qatordan kiriting</span><textarea rows="4" value={edit.form.options} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, options: event.target.value } })} required /></label>
                <label><span>To‘g‘ri javob</span><select value={edit.form.correctIndex} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, correctIndex: event.target.value } })}>{edit.form.options.split(/\r?\n/).filter((option) => option.trim()).map((option, index) => <option value={index} key={`${index}-${option}`}>{String.fromCharCode(65 + index)} · {option}</option>)}</select></label>
                <label className="aqb-form-wide"><span>Izoh · ixtiyoriy</span><textarea rows="2" value={edit.form.explanation} onChange={(event) => setEdit({ ...edit, form: { ...edit.form, explanation: event.target.value } })} /></label>
                <label className="aqb-form-wide">
                  <span>Rasm · WebP / JPG / PNG (avtomatik WebP ga o‘giriladi)</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      value={edit.form.image}
                      onChange={(event) => setEdit({ ...edit, form: { ...edit.form, image: event.target.value } })}
                      placeholder="masalan: 1-1.webp yoki /api/images/..."
                      style={{ flex: '1 1 220px' }}
                    />
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={uploadQuestionImage}
                    />
                    <button
                      type="button"
                      className="aqb-button"
                      disabled={uploadingImage}
                      onClick={() => imageInputRef.current?.click()}
                    >
                      {uploadingImage ? 'Yuklanmoqda...' : 'Rasm yuklash'}
                    </button>
                    {edit.form.image && (
                      <button
                        type="button"
                        className="aqb-button"
                        onClick={() => setEdit({ ...edit, form: { ...edit.form, image: '' } })}
                      >
                        Olib tashlash
                      </button>
                    )}
                  </div>
                </label>
                {edit.form.image && (
                  <div className="aqb-form-wide">
                    <img
                      src={imgSrc(edit.form.image)}
                      alt=""
                      loading="lazy"
                      style={{ maxHeight: '140px', borderRadius: '8px', border: '1px solid #e3e5ea' }}
                    />
                  </div>
                )}
              </div>
              <p className="aqb-form-hint">Yuklangan PNG/JPG rasmlar backendda avtomatik ravishda WebP formatiga (maks. 1200 px) o‘tkaziladi.</p>
              <div className="aqb-form-actions"><button type="button" className="aqb-button" onClick={() => setEdit(null)}>Bekor qilish</button><button type="submit" className="aqb-button aqb-button-primary">O‘zgarishni qo‘llash</button></div>
            </form>
          )}
          <div className="aqb-table-wrap">
            <table className="aqb-table">
              <thead><tr><th>Bilet</th><th>Mavzu</th><th>Savol</th><th>Variantlar</th><th>Amal</th></tr></thead>
              <tbody>
                {visibleQuestions.map(({ row }) => (
                  <tr key={row[0]}>
                    <td><span className="aqb-ticket">#{row[1]} · {row[2]}</span></td>
                    <td><span className="aqb-topic-chip">{draft.topics.find(([key]) => key === row[7])?.[1] || row[7]}</span></td>
                    <td><strong className="aqb-question-text">{row[3]}</strong><small className="aqb-question-id">{row[0]}</small></td>
                    <td><span className="aqb-options">{row[4].length} ta</span><small className="aqb-answer">To‘g‘ri: {String.fromCharCode(65 + row[5])}</small></td>
                    <td><div className="aqb-row-actions"><button type="button" className="aqb-icon-button" onClick={() => openEditQuestion(row)} aria-label={`${row[0]} savolini tahrirlash`}>✎</button><button type="button" className="aqb-icon-button aqb-danger" onClick={() => deleteQuestion(row)} aria-label={`${row[0]} savolini o‘chirish`}>×</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visibleQuestions.length && <div className="aqb-empty">Qidiruv bo‘yicha savol topilmadi.</div>}
          </div>
          <div className="aqb-pagination">
            <span>{filteredQuestions.length ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filteredQuestions.length)} / ${filteredQuestions.length}` : '0 ta natija'}</span>
            <div><button type="button" className="aqb-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Oldingi</button><span>{page} / {pages}</span><button type="button" className="aqb-button" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>Keyingi</button></div>
          </div>
        </div>
      )}
    </section>
  );
}

export default QuestionBankEditor;
