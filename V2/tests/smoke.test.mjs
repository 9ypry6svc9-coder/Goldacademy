import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
const worker = await readFile(new URL('../service-worker.js', import.meta.url), 'utf8');

function extractArray(source, declaration) {
  const start = source.indexOf(declaration);
  assert.notEqual(start, -1, declaration + ' declaration exists');
  const open = source.indexOf('[', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch.charCodeAt(0) === 92) escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '[') depth++;
    if (ch === ']') {
      depth--;
      if (depth === 0) return Function('return (' + source.slice(open, i + 1) + ')')();
    }
  }
  throw new Error('Unclosed array: ' + declaration);
}

test('curriculum contains exactly 8 levels and 12 lessons per level', () => {
  const topics = extractArray(html, 'const topics=');
  assert.equal(topics.length, 8);
  for (const level of topics) assert.equal(level.length, 12);
  assert.equal(topics.flat().length, 96);
});

test('all twelve learning zones are present and interactive entry points exist', () => {
  const modules = extractArray(html, 'const modules=');
  assert.equal(modules.length, 13);
  for (const name of ['Reading Room','Listening Lab','Speaking Lab','Grammar Battle','Word Quest','Daily Mission','Smart Review','Homework Center','AI Teacher','Story Mode','AI Learning Coach','AI Writing & Speaking','Error Clinic']) {
    assert.ok(modules.some(item => item[1] === name), name + ' exists');
  }
  assert.ok(html.includes('function openModule(index)'));
  assert.ok(html.includes('data-module='));
  assert.ok(html.includes('id="moduleView"'));
});


test('Level 1 has distinct vocabulary, reading passages, and grammar checks for all 12 lessons', () => {
  const words = extractArray(html, 'const vocab=');
  const questions = extractArray(html, 'const questions=');
  const readings = extractArray(html, 'const lessonTexts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 1 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 1 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 1 lesson has five vocabulary items');
});


test('Level 2 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level2Vocab=');
  const questions = extractArray(html, 'const level2Questions=');
  const readings = extractArray(html, 'const level2Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 2 lesson has five vocabulary items');
  assert.ok(html.includes('level2Vocab[x.n]'));
  assert.ok(html.includes('level2Questions[x.n]'));
  assert.ok(html.includes('level2Texts[x.n]'));
});

test('Level 4 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level4Vocab=');
  const questions = extractArray(html, 'const level4Questions=');
  const readings = extractArray(html, 'const level4Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 4 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 4 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 4 lesson has five vocabulary items');
  assert.ok(html.includes('x.l===3?level4Vocab[x.n]'));
  assert.ok(html.includes('x.l===3?level4Questions[x.n]'));
  assert.ok(html.includes('x.l===3?level4Texts[x.n]'));
});

test('Level 5 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level5Vocab=');
  const questions = extractArray(html, 'const level5Questions=');
  const readings = extractArray(html, 'const level5Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 5 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 5 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 5 lesson has five vocabulary items');
  assert.ok(html.includes('x.l===4?level5Vocab[x.n]'));
  assert.ok(html.includes('x.l===4?level5Questions[x.n]'));
  assert.ok(html.includes('x.l===4?level5Texts[x.n]'));
});

test('application JavaScript parses without syntax errors', () => {
  const marker = '<script>';
  const endMarker = '</script>';
  let cursor = 0, count = 0;
  while ((cursor = html.indexOf(marker, cursor)) !== -1) {
    const start = cursor + marker.length;
    const end = html.indexOf(endMarker, start);
    assert.notEqual(end, -1, 'script closing tag exists');
    new vm.Script(html.slice(start, end));
    count++;
    cursor = end + endMarker.length;
  }
  assert.ok(count > 0, 'inline application script exists');
});

test('Level 3 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level3Vocab=');
  const questions = extractArray(html, 'const level3Questions=');
  const readings = extractArray(html, 'const level3Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 3 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 3 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 3 lesson has five vocabulary items');
  assert.ok(html.includes('x.l===2?level3Vocab[x.n]'));
  assert.ok(html.includes('x.l===2?level3Questions[x.n]'));
  assert.ok(html.includes('x.l===2?level3Texts[x.n]'));
});

test('V2 storage and service worker are isolated from legacy app', () => {
  assert.ok(html.includes('goldEnglishAcademyV2'));
  assert.ok(worker.includes('gold-academy-v2-'));
  assert.ok(!worker.includes('goldacademy-v13'));
});

test('PWA manifest is valid and scoped to V2', () => {
  assert.equal(manifest.name, 'Gold English Academy V2');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
});

test('speech recognition is not represented as a fabricated score', () => {
  assert.ok(html.toLowerCase().includes('không chấm điểm phát âm'));
  assert.ok(!html.includes('pronunciationScore=100'));
});

test('backup import validates data and merges completed lessons', () => {
  assert.ok(html.includes('Array.isArray(b.completed)'));
  assert.ok(html.includes('new Set([...data.completed'));
  assert.ok(html.includes('gold-academy-v2-backup-'));
});

test('Level 6 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level6Vocab=');
  const questions = extractArray(html, 'const level6Questions=');
  const readings = extractArray(html, 'const level6Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 6 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 6 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 6 lesson has five vocabulary items');
  assert.ok(html.includes('x.l===5?level6Vocab[x.n]'));
  assert.ok(html.includes('x.l===5?level6Questions[x.n]'));
  assert.ok(html.includes('x.l===5?level6Texts[x.n]'));
});

test('Level 7 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level7Vocab=');
  const questions = extractArray(html, 'const level7Questions=');
  const readings = extractArray(html, 'const level7Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 7 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 7 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 7 lesson has five vocabulary items');
  assert.ok(html.includes('x.l===6?level7Vocab[x.n]'));
  assert.ok(html.includes('x.l===6?level7Questions[x.n]'));
  assert.ok(html.includes('x.l===6?level7Texts[x.n]'));
});

test('Level 8 has twelve authored vocabulary sets, readings, and grammar checks', () => {
  const words = extractArray(html, 'const level8Vocab=');
  const questions = extractArray(html, 'const level8Questions=');
  const readings = extractArray(html, 'const level8Texts=');
  assert.equal(words.length, 12);
  assert.equal(questions.length, 12);
  assert.equal(readings.length, 12);
  assert.equal(new Set(readings).size, 12, 'Level 8 reading passages are distinct');
  assert.equal(new Set(questions.map(item => item.q)).size, 12, 'Level 8 grammar prompts are distinct');
  for (const set of words) assert.equal(set.length, 5, 'each Level 8 lesson has five vocabulary items');
  assert.ok(html.includes('x.l===7?level8Vocab[x.n]'));
  assert.ok(html.includes('x.l===7?level8Questions[x.n]'));
  assert.ok(html.includes('x.l===7?level8Texts[x.n]'));
});

test('every grammar question has valid choices and a correct answer index', () => {
  for (const declaration of ['const questions=','const level2Questions=','const level3Questions=','const level4Questions=','const level5Questions=','const level6Questions=','const level7Questions=','const level8Questions=']) {
    const items = extractArray(html, declaration);
    for (const item of items) {
      assert.ok(Array.isArray(item.a) && item.a.length >= 2, declaration + ' choices');
      assert.ok(Number.isInteger(item.correct) && item.correct >= 0 && item.correct < item.a.length, declaration + ' correct answer');
      assert.ok(typeof item.why === 'string' && item.why.length > 0, declaration + ' explanation');
    }
  }
});

test('lesson completion and daily mission award XP only once', () => {
  assert.ok(html.includes('if(selectedAnswer!==q.correct)'));
  assert.ok(html.includes('grammarErrorLog.push'));
  assert.ok(html.includes('data.remedialProgress[item.question]'));
  assert.ok(html.includes('function classifyGrammarTopic(q)'));
  assert.ok(html.includes("id:'present-perfect'"));
  assert.ok(html.includes("id:'conditional'"));
  assert.ok(html.includes('topic:classifyGrammarTopic(q)'));
  assert.ok(html.includes('topicsMap.get(key)'));
  assert.ok(html.includes('if(index===12) body='));
  assert.ok(html.includes('if(!data.completed.includes(x.id))'));
  assert.ok(html.includes('data.xp+=50'));
  assert.ok(html.includes('data.daily.date===today()&&data.daily.done'));
  assert.ok(html.includes('data.xp+=20'));
});

test('backup import rejects malformed XP, streak, and notes while filtering lesson IDs', () => {
  assert.ok(html.includes('!Number.isFinite(b.xp)||b.xp<0'));
  assert.ok(html.includes('!Number.isFinite(b.streak??0)'));
  assert.ok(html.includes("!b.notes||typeof b.notes!=='object'||Array.isArray(b.notes)"));
  assert.ok(html.includes("typeof x==='string'&&/^L[1-8]-(0[1-9]|1[0-2])$/.test(x)"));
  assert.ok(html.includes('data.notes={...b.notes,...(data.notes||{})}'));
});

test('learning zones provide expanded level-specific practice banks', () => {
  assert.ok(html.includes('Reading comprehension · 10 câu luyện đọc'));
  assert.ok(html.includes('Grammar workout · 12 thử thách'));
  assert.ok(html.includes('Vocabulary vault'));
  assert.ok(html.includes('Speaking missions · 8 lượt luyện nói'));
  assert.ok(html.includes('Writing workshop · 6 bài viết'));
  assert.ok(html.includes('Listening workout · Nghe từ vựng'));
  assert.ok(html.includes('7-day mission calendar'));
  assert.ok(html.includes('Smart Review · 60-card review bank'));
  assert.ok(html.includes('const practiceWords=levelWords.slice(0,60)'));
  assert.ok(html.includes('const levelQuestions=questionLevels[lesson.l]'));
});


test('shared vocabulary visual dictionary is reused by lessons, review and visual games', () => {
  assert.ok(html.includes('const vocabularyVisuals={'), 'one central visual dictionary exists');
  assert.ok(html.includes('function visualForWord(word)'), 'stable normalized lookup exists');
  assert.ok(html.includes('const visualVocabulary=Object.entries(vocabularyVisuals)'), 'visual games derive their picture bank from the shared dictionary');
  assert.ok(html.includes('emoji=visualForWord(w.en).emoji'), 'Smart Review uses the shared lookup');
  assert.ok(html.includes("visualForWord(w.en).emoji+'</span><b>'+w.en"), 'lesson vocabulary uses the shared lookup');
  assert.ok(!html.includes('const pictureMap='), 'Smart Review does not maintain a duplicate map');
  const required = ['apple','banana','orange','carrot','dog','cat','rabbit','fish','car','bicycle','bus','plane','book','pencil','schoolbag','chair'];
  for (const word of required) assert.ok(html.includes(word+':{emoji:'), word+' has a stable visual entry');
});


test('Level 1–2 vocabulary has explicit entries in the shared visual dictionary', () => {
  const dictionaryStart = html.indexOf('const vocabularyVisuals={');
  const dictionaryEnd = html.indexOf('};', dictionaryStart);
  assert.ok(dictionaryStart >= 0 && dictionaryEnd > dictionaryStart);
  const keys = new Set([...html.slice(dictionaryStart, dictionaryEnd).matchAll(/([A-Za-z]+):\{emoji:/g)].map(match => match[1].toLowerCase()));
  const normalize = word => word.toLowerCase().replace(/[^a-z]/g, '');
  for (const declaration of ['const vocab=', 'const level2Vocab=', 'const level3Vocab=', 'const level4Vocab=', 'const level5Vocab=', 'const level6Vocab=', 'const level7Vocab=', 'const level8Vocab=']) {
    const words = extractArray(html, declaration).flat().map(item => normalize(item.en));
    for (const word of words) assert.ok(keys.has(word), declaration + ' visual missing for ' + word);
  }
});

test('AI Learning Coach uses saved progress, checkpoint evidence, and level-specific practice', () => {
  assert.ok(html.includes("if(index===10) body="));
  assert.ok(html.includes('id="coachSummary"'));
  assert.ok(html.includes('id="coachPlan"'));
  assert.ok(html.includes('id="coachQuiz"'));
  assert.ok(html.includes("goldEnglishAcademyV2AiEndpoint"));
  assert.ok(html.includes("checkpointAverage:average"));
  assert.ok(html.includes("Lượt luyện này không tự cộng điểm kiểm tra."));
});


test('AI Writing and Speaking assessment is Vietnamese-first and keeps honest transcript limitations', () => {
  assert.ok(html.includes("if(index===11) body="));
  assert.ok(html.includes('id="writingAssessmentText"'));
  assert.ok(html.includes('id="speakingAssessmentText"'));
  assert.ok(html.includes('data.aiAssessments=history.slice(-30)'));
  assert.ok(html.includes('Không chấm phát âm hay ngữ điệu thực tế từ văn bản.'));
  assert.ok(html.includes('Trả lời hoàn toàn bằng tiếng Việt.'));
});
