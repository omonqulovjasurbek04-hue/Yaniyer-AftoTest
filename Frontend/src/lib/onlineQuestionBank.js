// Admin pages can start without loading the student catalogue.
let bank = { ver: 0, topics: [], q: [] };

export function setQuestionBank(value) {
  if (!Array.isArray(value?.topics) || !Array.isArray(value.q) || !value.q.length) {
    throw new Error('Savollar formati noto‘g‘ri');
  }
  bank = value;
}

export const getQuestionBank = () => bank;
