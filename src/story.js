// ===================== СЮЖЕТ «МАЯК» =====================
const M = 'maxim', SA = 'sasha';
const sp = (who, emo, text, o) => say(who, text, Object.assign({ emo }, o || {}));
const th = (text, o) => say(M, text, Object.assign({ emo: 'neutral', name: 'Максим (про себя)' }, o || {}));
function tween(o, k, to, dur) { const from = o[k] == null ? 0 : o[k], t0 = T.now; return until(() => { const q = Math.min(1, (T.now - t0) / dur); o[k] = from + (to - from) * q; return q >= 1; }); }
const lose = (why, o) => fail(why, o);
// Правило мира: заражённые повторяют последнее, что было для них важно.
const voice = (text, o) => say('voice', text, Object.assign({ name: 'Голос за дверью' }, o || {}));
const tim = (text, o) => say('radio', text, Object.assign({ name: 'Тимофей', slow: 0 }, o || {}));
async function whistle(i, o = {}) { await wait(AU.theme(i, 'whistle', Object.assign({ g: 0.11 }, o))); }
function memo(id, hold = 3) { const p = SAVE.photos[id]; if (!p || !p.img) return; const im = new Image(); im.onload = async () => { const m = S.mem = { img: im, a: 0 }; await tween(m, 'a', 0.5, 1.6); await wait(hold); await tween(m, 'a', 0, 1.8); }; im.src = p.img; }
function mutters(ids, lines, gap = 3.2) { const id = S.id; let k = 0; (async () => { while (S.id === id) { await wait(gap * (0.7 + Math.random() * 0.6)); const av = ids.filter(q => S.actors[q] && S.actors[q].vis && S.actors[q].pose !== 'lie'); if (S.id !== id || !av.length) return; const w = av[k % av.length]; murmur(w, lines[k++ % lines.length]); } })(); }
const PHOTOS = [['garage', 'Все вместе'], ['roof', 'Огонёк на вышке'], ['ward', 'Утро в палате'], ['camp', 'Костёр у школы'], ['bridge', 'Нихат в тумане'], ['gate', 'Свет над стеной'], ['ep', 'Щелчок']];
const CHAPTERS = [
  { t: 'Пролог. Гараж', s: 'Последний нормальный вечер', seg: 0 },
  { t: 'Глава 1. Тишина', s: 'Три года спустя', seg: 2 },
  { t: 'Глава 2. Больница', s: 'Денис и Настя', seg: 4 },
  { t: 'Глава 3. Белая', s: 'Школа и костёр', seg: 8 },
  { t: 'Глава 4. Мост', s: 'Нихат', seg: 10 },
  { t: 'Глава 5. Маяк', s: 'Сорок километров', seg: 12 },
  { t: 'Эпилог', s: 'Год спустя', seg: 14 },
];

// ---------------- ПРОЛОГ ----------------
async function P1() {
  const era = 'before';
  scene('garage', {}, { cam: 30 }); mus(null); amb(['party']); warm('mother');
  act('timofey', { x: 56, era, dir: 1 }); act(M, { x: 96, era, dir: 1 }); act('nastya', { x: 132, era, dir: 1 }); act('denis', { x: 156, era, dir: -1 });
  act(SA, { x: 196, era, dir: -1 }); act('yulia', { x: 236, era, dir: -1 }); act('nihat', { x: 296, era, dir: -1 });
  await fadeIn(0.7);
  (async () => { await whistle(0); await whistle(1); await whistle(2, { cut: 1 }); })();
  await nar('Декабрь. Гараж Тимофея. Последний вечер, когда всё было нормально.');
  await nar('Тимофей свистит. Одну и ту же мелодию — и каждый раз обрывает на одном и том же месте.');
  await sp(SA, 'smile', 'Тим, у неё вообще есть конец?');
  await sp('timofey', 'smile', 'Есть. Дед насвистывал. А я забыл. Вспомню — вам первым насвищу.');
  mus('warm');
  await sp('timofey', 'neutral', 'Так. Все замолчали на минуту. У меня подарок.');
  await walk('timofey', 82); face(M, 'timofey');
  await comic([{ x: 40, y: 20, w: 240, h: 140, draw: CU.radioHand, o: { sleeve: '#a8302a' }, cap: 'Две рации. Старые, армейские, перемотанные изолентой.' }]);
  await sp('timofey', 'neutral', 'Нашёл на складе, две недели паял. Одна тебе, Макс. Вторая — Саше.');
  await sp(SA, 'surprised', 'Почему нам?');
  await sp('timofey', 'sly', 'Потому что вы вечно теряетесь в разных концах города и звоните мне. А я не справочная.');
  await sp(M, 'smile', 'Сколько берут?');
  await sp('timofey', 'neutral', 'Километров пять. Третий канал. Третью себе собрал, из остатков. Кнопка западает, но живая.');
  await sp('timofey', 'neutral', 'Теперь главное. Слышишь, но говорить не можешь — щёлкни два раза. Это значит: «я здесь». Попробуй.');
  hideBox(); await clicks({ hint: 'Нажми два раза — «я здесь»' });
  await wait(0.4); sfx('pttfar'); await wait(0.9);
  await sp('timofey', 'soft', 'Принял. Ты здесь.');
  await sp(SA, 'soft', 'Спасибо, Тим. Правда.');
  act(M, { prop: 'radio' });
  await explore({ hot: [
    { id: 'timofey', x: 82, label: 'Тимофей', kind: 'talk', fn: async () => {
      await sp('timofey', 'soft', 'Видал? Все пришли. Я три недели каждого обзванивал.');
      await sp(M, 'smile', 'Зачем столько мучений?');
      await sp('timofey', 'neutral', 'Потому что если вас не собирать, вы разбежитесь. Каждый по своим делам. И однажды окажется, что полгода не виделись.');
      await sp('timofey', 'smile', 'Кто-то должен держать свет включённым. Чтобы было куда прийти.');
    } },
    { id: 'nastya', x: 132, label: 'Настя', kind: 'talk', fn: async () => {
      await sp('nastya', 'worried', 'Макс, ты не видел мой телефон?');
      await sp(M, 'sly', 'Он у тебя в руке.');
      await sp('nastya', 'surprised', '…Точно. Я с ним уже минут десять так хожу.');
      await sp('nastya', 'neutral', 'Мама писала — у неё температура. Соседка укусила, представляешь? Говорит, приедет вечером, холодно одной.');
    } },
    { id: 'denis', x: 156, label: 'Денис', kind: 'talk', fn: async () => {
      await sp('denis', 'determined', 'Макс. Честно. Если начнётся конец света — я в твоей команде?');
      await sp(M, 'sly', 'Ты же первым сбежишь.');
      await sp('denis', 'laugh', 'Я? Я буду героически отвлекать. Громко. Это мой талант.');
      await sp('denis', 'soft', 'А Настю я никому не отдам. Даже концу света.');
    } },
    { id: 'yulia', x: 236, label: 'Юля', kind: 'talk', fn: async () => {
      await sp('yulia', 'worried', 'Слушай. Уже сорок минут на всех частотах одно и то же.');
      await sp(M, 'neutral', 'Что именно?');
      await sp('yulia', 'worried', 'Не разобрать. Шум и голос. Как будто кто-то читает с листа и боится.');
      await sp('yulia', 'soft', 'Если что-то случится — я выйду в эфир. Я всегда хотела свою передачу. Будете слушать?');
      await sp(M, 'smile', 'Каждый вечер.');
    } },
    { id: 'nihat', x: 296, label: 'Нихат', kind: 'talk', fn: async () => {
      await sp('nihat', 'neutral', 'Аккумулятор садится. Если что — заводить с толкача.');
      await sp(M, 'neutral', '«Если что» — это что?');
      await sp('nihat', 'tired', 'Если что.');
      await sp('nihat', 'neutral', 'Не люблю, когда по радио повторяют одно и то же.');
    } },
    { id: SA, x: 196, label: 'Саша', kind: 'talk', fn: async () => {
      await sp(SA, 'smile', 'Макс. Давай всех сфотографируем. Пока Денис не начал петь.');
      await choose([{ t: 'Собрать всех у машины' }]);
      for (const id of ['timofey', 'nastya', 'denis', 'yulia', 'nihat']) face(id, 1);
      walk('timofey', 116, { nowait: true }); face(SA, -1);
      await wait(0.9); for (const id of ['timofey', M, 'nastya', 'denis', SA, 'yulia', 'nihat']) { const a = S.actors[id]; a.dir = a.x < 190 ? 1 : -1; }
      camTo(190); await wait(0.6);
      await photo('garage', 'Все вместе');
      await sp(SA, 'soft', 'Распечатаю и повешу дома. Чтобы помнить, какими мы были.');
      await sp(M, 'sly', 'Мы и сейчас такие.');
      await sp(SA, 'smile', 'Вот и запомним.');
    } },
    { id: 'radio', x: 64, label: 'Прибавить радио на верстаке', kind: 'go', walk: true },
  ] });
  // новости
  amb(['static']); mus('uneasy', 1);
  await say('radio', '…повторяем. Не покидайте квартиры. Не открывайте двери. Не подходите к заболевшим, даже если это ваши…', { name: 'Радио' });
  await say('radio', '…они повторяют… не отвечайте им… они только повторяют… ш-ш-ш…', { name: 'Радио' });
  mus(null, 0.6); flicker(1.6); await wait(1.7); sceneE({ dark: true }); amb(['creep']); S.tens = 0.3;
  await wait(1.6); sfx('knock', 0, 0.7); await wait(1.9);
  await voice('Настя… Открой. Холодно.', { name: 'Голос за воротами', pan: 0.7 });
  face('nastya', 1);
  await sp('nastya', 'surprised', 'Мама? Это мама! Она всё-таки приехала!');
  walk('nastya', 262, { nowait: true }); camTo(290);
  await wait(1); sfx('knock', 0, 0.7); await wait(1.4);
  await voice('Настя… Открой. Холодно.', { name: 'Голос за воротами', pan: 0.7 });
  mus('dread', 1);
  await sp('yulia', 'scared', 'Она сказала это точно так же. Слово в слово.', { cam: false });
  await sp('nihat', 'worried', 'Настя. Отойди от ворот.', { cam: false });
  const mv = await choose([{ t: '(Оттащить Настю)' }, { t: 'Настя, это не она!' }], { time: 5, def: 1 });
  if (mv === 0) { walk('nastya', 236, { nowait: true }); await sp('nastya', 'angry', 'Пусти! Там мама!', { cam: false }); } else await sp('nastya', 'cry', 'Ты что говоришь? Это её голос!', { cam: false });
  sfx('scrape', 0, 0.6); await wait(1.6);
  await voice('Наст… ткрой… хол… лод… но…', { name: 'Голос за воротами', pan: 0.6 });
  hideBox(); await dread(2.4);
  await scare({ kind: 'mother' }); sfx('bang'); sceneE({ attack: true, bang: true }, true); amb(['horde']); mus('chase', 0.2);
  act('zmom', { ch: 'z', look: 'mother', x: 366, dir: -1, seed: 2 });
  for (const id of ['timofey', 'nastya', 'denis', SA, 'yulia', 'nihat', M]) face(id, 1);
  await sp('nihat', 'shout', 'Все от ворот!');
  await sp('timofey', 'shout', 'В машину! Нихат, заводи!', { auto: 0.8 });
  walk('nihat', 300, { run: 1, nowait: true }); walk('yulia', 260, { run: 1, nowait: true }); walk('nastya', 240, { run: 1, nowait: true }); walk('denis', 250, { run: 1, nowait: true });
  hideBox();
  while (!await dodge({ kinds: ['hands', 'debris'], time: 9, hint: 'Веди огонёк пальцем — пробейся к машине!' })) await lose('Тебя утащили под ворота.', { kind: 'mother' });
  for (const id of ['nastya', 'denis', 'yulia', 'nihat']) hide(id);
  sfx('engine'); amb(['horde', 'car']);
  act('zmom', { x: 372 }); act('z2', { ch: 'z', x: 402, dir: -1, seed: 3 });
  act(M, { x: 200, dir: 1 }); act(SA, { x: 220, dir: 1, era }); act('timofey', { x: 300, dir: 1, prop: 'flare' });
  sfx('flare'); sceneE({ flare: true, flareX: 306 }); camTo(290);
  await sp('timofey', 'determined', 'Они идут на свет. Езжайте. Я подержу и догоню.');
  const v = await choose([{ t: 'Тим, бросай! Едем!' }, { t: '(Схватить его за плечо)' }, { t: '(Затолкать Сашу в машину)', mem: 'Саша запомнит это' }], { time: 5, def: 2 });
  if (v === 0) await sp('timofey', 'angry', 'Макс! Рации. Не потеряйте друг друга. Всё. Пошёл!');
  if (v === 1) await sp('timofey', 'soft', 'Отпусти, Макс. Кто-то должен держать свет. Иди.');
  if (v === 2) { await sp(SA, 'cry', 'Тима! ТИМА!'); await sp('timofey', 'smile', 'Третий канал. Не перепутайте.'); }
  mus(null, 1.2); walk('timofey', 350, { nowait: true }); await wait(1.4);
  await fadeOut(0.8);
}
async function P2() {
  scene('mirror', { fade: 1 }); amb(['car', 'static']); mus(null, 0.5);
  const b = { era: 'before' };
  await fadeIn(0.6);
  await nar('Красный огонёк в зеркале заднего вида. Он становится меньше.');
  await sp('nastya', 'cry', 'Там была мама…', b);
  await sp('denis', 'sad', 'Нет, Насть. Уже нет.', b);
  await wait(0.8); sfx('ptt');
  await tim('…Макс. Приём. Слышишь меня?');
  hideBox(); await clicks({ hint: 'Нажми два раза — «я здесь»' });
  await tim('О. Два щелчка. Работает моя железка.');
  await sp(SA, 'shout', 'Тим! Мы разворачиваемся!', b);
  await tim('Не вздумайте. Они все тут, вокруг света. Пока горит — за вами никто не пойдёт.');
  tween(S.e, 'fade', 0.6, 6);
  await sp('nihat', 'tired', 'Фальшфейер горит пять минут.', b);
  await tim('Я всё слышу, Нихат. Уже четыре.');
  await tim('Саш. Фотографию распечатай. Ты обещала.');
  await sp(SA, 'cry', '…Распечатаю. Тим, пожалуйста…', b);
  await tim('Макс… Нажми ещё раз. Чтобы кто-то был на линии.');
  hideBox(); await clicks({ hint: 'Нажми — «я здесь»' });
  tween(S.e, 'fade', 0.3, 5);
  await tim('Вот. Хорошо. Так и сидите.', { slow: 1 });
  await tim('Я посвищу, ладно? А то их слышно.', { slow: 1 });
  hideBox(); tween(S.e, 'fade', 0.1, 8);
  await whistle(0, { radio: 1, g: 0.2, tempo: 0.9 }); await wait(0.25); await whistle(1, { radio: 1, g: 0.18, tempo: 0.85 }); await wait(0.5);
  await whistle(2, { radio: 1, g: 0.16, tempo: 0.75, cut: 1 });
  sfx('cutoff'); amb(['car']); await wait(3.4);
  await sp(SA, 'scared', 'Тим?', b);
  hideBox(); await clicks({ hint: 'Щёлкни ему' }); AU.hush(6.5, 0.25); await wait(3);
  await clicks({ hint: 'Ещё раз' }); await wait(1.4);
  await tween(S.e, 'fade', 0, 2.2); await wait(1.6);
  await nar('Третий канал. Тишина.');
  await fadeOut(0.5);
  scene('black'); amb([]); await wait(1.2);
  await title('МАЯК', '', 5);
  await title('ТРИ ГОДА СПУСТЯ', '', 4.2);
}

// ---------------- ГЛАВА 1. ТИШИНА ----------------
async function C1a() {
  scene('flat', {}, { cam: 20 }); mus('snow'); warm('neighbor'); amb(['wind', 'room']);
  act(SA, { x: 88, dir: 1 }); act(M, { x: 196, dir: -1 });
  await fadeIn(0.6);
  await title('ТИШИНА', 'глава первая', 4);
  await nar('Девятый этаж. Двое. Три года.');
  await wait(0.6); sfx('knock', 0, 0.8); await wait(1.5);
  await voice('Соли… не одолжите?..', { pan: 0.8 });
  await sp(SA, 'tired', 'Вера Павловна. Восемьдесят шестая квартира.');
  await th('Они повторяют последнее, что было для них важно. По кругу. Пока ходят.');
  await th('Вера Павловна третий год просит соли.');
  await sp(SA, 'tired', 'Тысяча девяносто шесть.');
  await sp(M, 'neutral', 'Что?');
  await sp(SA, 'tired', 'Дней. Каждое утро ставлю палочку на обоях за шкафом.');
  await sp(M, 'neutral', 'Зачем?');
  await sp(SA, 'sad', 'Чтобы знать, что время ещё идёт. Иногда кажется, что нет.');
  await explore({ hot: [
    { id: SA, x: 88, label: 'Саша', kind: 'talk', fn: async () => {
      await sp(SA, 'neutral', 'Воды в баке на два дня. Гречки — на неделю, если не жадничать.');
      await sp(M, 'neutral', 'Схожу в восьмой дом. Там ещё не всё вынесли.');
      await sp(SA, 'tired', 'Ты это говорил про шестой. И про седьмой.');
      await sp(SA, 'sad', 'Я не жалуюсь. Просто… иногда кажется, что мы последние.');
      const v = await choose([{ t: 'Мы не последние.' }, { t: 'Может, и так. Но мы есть.', trust: 1, mem: 'Саша запомнит это' }, { t: '(Промолчать)' }]);
      if (v === 0) await sp(SA, 'tired', 'Ты всегда так говоришь. Хотелось бы хоть раз увидеть доказательство.');
      if (v === 1) await sp(SA, 'soft', '…Да. Мы есть. Это уже что-то.');
      if (v === 2) await sp(SA, 'sad', 'Вот и я про то же.');
    } },
    { id: 'photos', x: 180, my: 128, label: 'Фотографии', kind: 'look', fn: async () => {
      await th('Распечатала всё-таки. Гараж. Тимофей, Денис, Настя, Нихат, Юля.');
      await th('Тим так и не догнал. Остальных мы потеряли в первую же неделю. Не мёртвыми — просто потеряли.');
      await th('Иногда я разговариваю с этой фотографией. Саша делает вид, что не слышит.');
    } },
    { id: 'win', x: 84, my: 110, label: 'Окно', kind: 'look', gap: 26, fn: async () => {
      await th('Старая телевышка за рекой. Сорок километров отсюда.');
      await th('Три года на ней темно. Как и везде.');
    } },
    { id: 'door', x: 328, label: 'Дверь', kind: 'look', fn: async () => {
      await th('Шкаф, две доски, тридцать гвоздей. Держит.');
      sfx('scrape', 0, 0.8); await voice('Соли… не одолжите?..', { pan: 0.8 });
      await th('Она приносила нам пирожки. Когда ещё была Верой Павловной.');
    } },
    { id: 'radio', x: 200, my: 80, label: 'Приёмник', kind: 'go', walk: true },
  ] });
  act(M, { pose: 'radio' }); face(M, 1);
  await th('Двадцать один ноль-ноль. Сначала — третий канал.');
  hideBox(); await clicks({ hint: 'Два щелчка. Как каждый вечер' });
  await wait(2.4);
  await th('Тысяча девяносто шесть вечеров. Никто не отвечает. Я всё равно щёлкаю.');
  await th('Теперь — остальные частоты. Обычно там только шум.');
  amb(['static', 'wind']);
  if (!await tune({ target: 0.71 })) { }
  act(M, { pose: 'stand' }); amb(['wind', 'room']); mus(null);
  await say('radio', '…если вы слышите — вы не одни. У нас есть стены, еда и свет.', { name: 'Голос в эфире', slow: 1 });
  await sp(SA, 'surprised', 'Макс… Это же…');
  await say('radio', 'Старая телевышка за рекой. Сегодня мы зажжём на ней огонь. Идите на свет.', { name: 'Голос в эфире', slow: 1 });
  sceneE({ beacon: true }); sfx('swell'); mus('hope');
  walk(SA, 96, { nowait: true }); face(SA, -1);
  await sp(SA, 'cry', 'Смотри! Макс, смотри, она горит!');
  await say('radio', 'Максим. Саша. Я знаю, что вы живы. Пожалуйста.', { name: 'Юля', slow: 1 });
  await say('radio', '…ш-ш-ш…', { name: 'Рация' });
  await sp(SA, 'cry', 'Это Юля. Это Юля, Макс. Она нас помнит.');
  await sp(M, 'surprised', 'Сорок километров. Через реку.');
  const v = await choose([{ t: 'Идём. Завтра на рассвете.', trust: 1, mem: 'Саша запомнит это' }, { t: 'Это может быть ловушка.', flag: 'doubt' }]);
  if (v === 0) { await sp(SA, 'surprised', 'Правда?'); await sp(SA, 'soft', 'Я думала, придётся тебя уговаривать.'); }
  else {
    await sp(SA, 'angry', 'Ловушка? Это Юля, Макс. Юля, которая плакала над мультиками про собак.');
    await sp(M, 'determined', 'Три года прошло. Людей меняет и меньшее.');
    await sp(SA, 'angry', 'Тогда я пойду одна.');
    await choose([{ t: 'Одна ты не пойдёшь.' }]);
    await sp(SA, 'tired', 'Значит, вместе. Как всегда.');
  }
  // орда
  mus(null, 1.5); amb(['wind']); await wait(2);
  await sp(SA, 'neutral', 'Макс. Ты слышишь?');
  await sp(M, 'neutral', 'Нет. Ничего не слышу.');
  await sp(SA, 'scared', 'Вот именно. Вера Павловна замолчала.');
  mus('dread', 1.5); S.tens = 0.35; await wait(1);
  await sp(M, 'worried', 'Стой здесь. Посмотрю в глазок.');
  hideBox(); face(SA, 1); await walk(M, 306, { speed: 24 }); camTo(300); await wait(0.6);
  await peep();
  await scare({ kind: 'neighbor' }); act('znb', { ch: 'z', look: 'neighbor', x: 346, dir: -1, seed: 1 });
  sfx('bang'); sceneE({ hands: true }); amb(['horde', 'wind']); S.tens = 0; mus('action', 0.2);
  await voice('СОЛИ! СОЛИ! СОЛИ!', { auto: 0.5, pan: 0.7 });
  await th('Радио. Мы его слишком громко слушали.');
  await walk(M, 300, { run: 1 }); face(M, 1); face(SA, 1);
  await sp(SA, 'shout', 'Держи дверь! Я соберу рюкзаки!', { auto: 0.7 }); hideBox();
  while (!await mash({ need: 22, time: 6, hint: 'Жми быстро — держи дверь!', onTap: () => sfx('wood') })) await lose('Дверь не выдержала.', { kind: 'neighbor' });
  sfx('glass'); shake(5);
  await sp(SA, 'shout', 'Окно! На крышу, к лестнице!', { auto: 0.7 }); hideBox();
  while (!await dodge({ kinds: ['hands', 'glass'], time: 8, hint: 'Веди огонёк — к окну, мимо рук!' })) await lose('Вера Павловна вошла. Все они вошли.', { kind: 'neighbor', how: 'side' });
  await fadeOut(2);
}
async function C1b() {
  scene('roofs', { plank: true, beacon: true }, { snow: 60, cam: 40 }); mus('snow'); amb(['wind']);
  act(M, { x: 140, dir: 1, yo: 0 }); act(SA, { x: 172, dir: 1 });
  await fadeIn(0.6);
  await nar('Крыша соседнего дома. Между крышами — шесть метров пустоты и доска.');
  await walk(SA, 300); face(SA, -1); camTo(220);
  await sp(SA, 'worried', 'Не смотри вниз. Я серьёзно, Макс, не смотри вниз.');
  await walk(M, 194); hideBox();
  const me = S.actors[M];
  while (true) {
    me.x = 194; me.yo = 0; me.pose = 'walk'; const bt0 = T.now;
    until(() => { if (!S.mg) return true; const nx = 194 + Math.min(1, (T.now - bt0) / 7) * 62; me.dist += Math.abs(nx - me.x) * 1.5; me.x = nx; me.pose = 'walk'; return false; });
    if (await balance({ time: 7, hint: 'Ветер! Касайся левой или правой стороны экрана' })) break;
    me.pose = 'stand'; sfx('wood'); await tween(me, 'yo', 60, 0.6); await lose('Девять этажей.', { kind: null });
  }
  me.pose = 'stand'; me.x = 256; await walk(M, 276);
  await sp(SA, 'soft', 'Видишь? Ты даже не смотрел вниз.');
  await sp(M, 'sly', 'Смотрел. Всё время.');
  face(SA, 1); face(M, 1); camTo(380);
  await wait(1.2);
  await sp(SA, 'soft', 'Видишь? Он горит.');
  await photo('roof', 'Огонёк на вышке');
  await sp(M, 'determined', 'Сорок километров.');
  await sp(SA, 'determined', 'Значит, сорок километров.');
  mus(null, 1); hideBox(); await wait(1.8); sfx('pttfar'); await wait(2);
  await sp(SA, 'surprised', '…Это твоя рация?');
  await sp(M, 'scared', 'Третий канал.');
  await sp(SA, 'surprised', 'Юля?');
  await sp(M, 'worried', 'Юля про третий канал не знала.');
  await wait(0.6); sfx('pttfar'); await wait(1.6);
  await fadeOut(1);
}

// ---------------- ГЛАВА 2. БОЛЬНИЦА ----------------
async function C2a() {
  scene('street', {}, { snow: 30, cam: 0 }); mus('stalk'); amb(['wind', 'creep']);
  act(M, { x: 24, dir: 1, pose: 'crouch' }); act(SA, { x: 8, dir: 1, pose: 'crouch' });
  act('z1', { ch: 'z', x: 230, dir: 1, seed: 2 }); act('z2', { ch: 'z', x: 380, dir: -1, seed: 4 }); act('z3', { ch: 'z', x: 530, dir: 1, seed: 5 }); warm('walker', 'maw');
  await fadeIn(0.6);
  await title('БОЛЬНИЦА', 'глава вторая', 4);
  await nar('Город не умер. Он просто стоит и ждёт.');
  await sp(SA, 'worried', 'Нам через проспект, мимо больницы. Иначе крюк в полдня.', { cam: false });
  await sp(SA, 'determined', 'Они не видят, пока не повернутся. Иди, когда отвернутся. Замри, когда смотрят.', { cam: false });
  hideBox(); mutters(['z1', 'z2', 'z3'], ['…двадцать третий… когда двадцать третий…', '…мам, я перезвоню… я перезвоню…', '…вы выходите?.. вы выходите?..', '…подержите дверь… подержите…', '…я уже у подъезда…']);
  while (!await stealth({ watchers: ['z1', 'z2', 'z3'], follow: SA, from: 24, to: 616 })) { await lose('Тебя заметили.', { how: 'side' }); act(M, { x: 24, dir: 1, pose: 'crouch' }); act(SA, { x: 8, dir: 1, pose: 'crouch' }); S.cam = S.camT = 0; }
  hideBox(); await wait(0.8); sfx('pttfar'); await wait(1.3);
  await sp(SA, 'scared', 'Опять. Выключи её, Макс. Они услышат!');
  await sp(M, 'worried', 'Он идёт за нами. Тот, кто щёлкает.');
  await fadeOut(1.2);
}
async function C2b() {
  scene('hospital', {}, { snow: 30, cam: 40 }); amb(['wind', 'creep']); mus('horror'); sfx('distant', 2);
  act(M, { x: 60, dir: 1 }); act(SA, { x: 40, dir: 1 });
  await fadeIn(0.6);
  await walk(M, 150, { nowait: true }); await walk(SA, 128);
  sfx('door'); act('denis', { x: 222, dir: -1, prop: 'pipe' });
  await sp('denis', 'shout', 'Стоять! Ещё шаг, и я…');
  await sp('denis', 'surprised', '…Макс? Саша?');
  await sp(SA, 'surprised', 'Денис!');
  act('denis', { prop: null });
  await sp('denis', 'cry', 'Вы живые. Вы, чёрт возьми, живые.');
  await sp(M, 'soft', 'А ты всё такой же громкий.');
  await sp('denis', 'sad', 'Настя внутри. Ей плохо, Макс. Кашляет третий день. Кровью.');
  await sp('denis', 'cry', 'Я думал, я её похороню. Я уже место выбрал. Под окном, где земля не такая твёрдая.');
  await fadeOut(1.2);
  scene('ward'); amb(['room', 'wind']); mus('sad');
  act('nastya', { x: 226, yo: -44, pose: 'lie', dir: -1, sick: 1 }); act('denis', { x: 172, dir: 1 }); act(SA, { x: 146, dir: 1 }); act(M, { x: 90, dir: 1 });
  await fadeIn(0.8);
  await sp('nastya', 'tired', 'Пятьдесят восемь… пятьдесят девять… пятьдесят…');
  await sp('denis', 'soft', 'Шестьдесят.');
  await sp('nastya', 'soft', 'Шестьдесят. Спасибо.');
  await sp('denis', 'tired', 'Считает до ста, чтобы не уснуть. И каждый раз сбивается. Я подсказываю.');
  await explore({ hot: [
    { id: 'nastya', x: 214, my: 70, label: 'Настя', kind: 'talk', noFace: 1, fn: async () => {
      await sp('nastya', 'tired', 'Макс… Ты похудел. Или это я плохо вижу.');
      await sp('nastya', 'soft', 'Я тут лежу и вспоминаю, выключила ли утюг. Три года назад. Смешно, да?');
      await sp(M, 'soft', 'Выключила.');
      await sp('nastya', 'smile', 'Спасибо. Сразу легче.');
    } },
    { id: 'denis', x: 172, label: 'Денис', kind: 'talk', fn: async () => {
      await sp('denis', 'worried', 'В подвале — склад аптеки. Я туда ходил. Два раза.');
      await sp('denis', 'scared', 'Там темно. И там кто-то есть. Я дальше первого стеллажа не прошёл.');
      await sp('denis', 'sad', 'Нужны антибиотики. Настя написала мне название на руке. Смыло.');
      await sp(M, 'neutral', 'Найду.');
    } },
    { id: SA, x: 146, label: 'Саша', kind: 'talk', fn: async () => {
      await sp(SA, 'worried', 'Я останусь с ней. Вода, компрессы, температура.');
      await sp(SA, 'determined', 'Иди. И, Макс… вернись. Без героизма.');
    } },
    { id: 'win', x: 153, my: 110, label: 'Окно', kind: 'look', fn: async () => {
      await th('Под окном — ровный прямоугольник снега. Денис расчистил его заранее.');
      await th('Он правда собирался.');
    } },
    { id: 'go', x: 20, label: 'Спуститься в подвал', kind: 'go' },
  ] });
  await fadeOut(1);
}
async function C2c() {
  scene('basement', {}, { cam: 0 }); amb(['hum', 'creep']); mus('stalk');
  act(M, { x: 40, dir: 1, prop: 'torch' });
  await fadeIn(0.6);
  await th('Темно, как в закрытых глазах. Фонарик садится.');
  hideBox();
  await search({ hint: 'Веди лучом. Коснись предмета в свете.', sx: 120, sy: 120, items: [
    { x: 64, y: 100, label: 'Пустые коробки. Кто-то был здесь раньше.' },
    { x: 150, y: 128, label: 'Таблетки от давления. Не то.' },
    { x: 230, y: 100, label: 'Детский сироп. Пустой.' },
    { x: 284, y: 128, good: true, id: 'bandage' },
  ] });
  toast('Бинты. Сухие. Пригодятся.'); G.flags.bandage = true;
  // фонарик гаснет: аптекарь
  flicker(1.2); await wait(1.3); S.dark = 0; sfx('click'); mus(null, 0.3);
  act('zeye', { ch: 'z', look: 'maw', x: 250, dir: -1, seed: 5, alpha: 0 });
  await wait(1.6);
  await voice('Рецепт… у вас есть рецепт?..', { name: 'Голос между стеллажами', pan: -0.6 });
  await th('Здесь кто-то есть. Не дышать.');
  hideBox(); mus('dread', 1);
  while (!await breath({ kind: 'maw', time: 7.4 })) { await lose('Он услышал, как ты дышишь.', { kind: 'maw' }); S.dark = 0; }
  mus('stalk', 1); await wait(0.5); sfx('steps', 0, 0.7);
  await voice('Следующий… следующий…', { name: 'Голос между стеллажами', pan: 0.8 });
  await wait(1); sfx('click'); hide('zeye'); S.dark = null;
  await th('Ушёл. Коробку. Найти коробку — и наверх.');
  S.e.torch = null;
  await walk(M, 300); camTo(400); sfx('groan', 0.5);
  await th('Дальше. К последним стеллажам.');
  hideBox();
  await search({ hint: 'Красная коробка. Ищи.', sx: 200, sy: 120, items: [
    { x: 368, y: 128, label: 'Шприцы. Без лекарства бесполезны.' },
    { x: 420, y: 72, label: 'Пусто. Только пыль.' },
    { x: 404, y: 128, good: true, id: 'pills' },
  ] });
  S.e.torch = null;
  await comic([{ x: 70, y: 24, w: 180, h: 120, draw: CU.pills, cap: 'Красная коробка. Десять ампул.' }]);
  // нападение
  mus(null, 0.6); await wait(1); sfx('drip'); await wait(1.1); sfx('drip');
  await th('Капает. На коробку. Красным.');
  hideBox(); await dread(1.7);
  act('zb', { ch: 'z', look: 'maw', x: 392, dir: -1, seed: 5 }); await scare({ kind: 'maw', how: 'drop' }); face(M, 1); mus('chase', 0.2);
  S.e.torch = { x: S.actors[M].x + 6, y: 120, r: 150, c: '#eef4ff', i: 1, cone: { a: 0, s: 0.32 } };
  walk('zb', 330, { speed: 50, nowait: true }); act(M, { prop: 'pipe' });
  await sp(M, 'scared', '…!', { auto: 0.4 }); hideBox();
  while (!await rings({ n: 3, allow: 1, hint: 'Бей, когда круг сожмётся!' })) await lose('Следующим был ты.', { kind: 'maw' });
  act('zb', { pose: 'lie', walkTo: null }); sfx('gore'); shake(4); S.decals.push({ x: 320, y: 161, w: 14, h: 2, c: '#5a1418' });
  mus(null, 1); await wait(1.2); await th('На халате — бейджик. «Аптекарь Олег». Он до последнего спрашивал рецепт.');
  await fadeOut(1);
}
async function C2d() {
  scene('ward'); amb(['room', 'wind']); mus('sad');
  act('nastya', { x: 226, yo: -44, pose: 'lie', dir: -1, sick: 1 }); act('denis', { x: 186, dir: -1 }); act(SA, { x: 146, dir: 1 }); act(M, { x: 110, dir: 1 });
  await fadeIn(0.8);
  await sp('denis', 'surprised', 'Нашёл? Ты нашёл…');
  await sp(M, 'neutral', 'Десять ампул. По одной в день, если верить коробке.');
  await sp(SA, 'determined', 'Отдай ей всё. Мало ли, сколько ей понадобится.');
  await sp('denis', 'worried', 'Нет. Вам сорок километров идти. Возьмите хоть пару.');
  const v = await choose([{ t: 'Отдать всё Насте', trust: 1, mem: 'Саша запомнит это' }, { t: 'Оставить две ампулы', flag: 'keptPills', mem: 'Это ещё пригодится' }]);
  if (v === 0) { await sp('denis', 'cry', 'Макс… Я тебе должен. Всю жизнь буду должен.'); }
  else { await sp(SA, 'worried', 'Хорошо. Ты прав, наверное.'); await sp('denis', 'soft', 'Правильно. Вы тоже живые люди.'); }
  await fadeOut(1.2);
  sceneE({ morning: true }, true); act('nastya', { sick: 0 }); mus('hope'); amb(['room']);
  await fadeIn(0.6);
  await nar('Три ночи. На четвёртое утро Настя попросила есть.');
  await sp('nastya', 'soft', 'Я сегодня проснулась и сразу вспомнила, какой день. Это хороший знак?');
  await sp('denis', 'laugh', 'Ты не помнила, какой день, и до всего этого.');
  await sp('nastya', 'smile', 'Вот. Значит, выздоравливаю.');
  await sp('denis', 'neutral', 'Вы к вышке?');
  await sp(M, 'determined', 'Юля в эфире. Там люди.');
  await sp('denis', 'determined', 'Насте нужно ещё дня три. Потом мы за вами. Проспект ведёт прямо к вышке.');
  await sp('nastya', 'smile', 'Мы догоним.');
  await sp(SA, 'sad', 'Не говори так. Тимофей тоже так говорил.');
  await sp(SA, 'soft', 'Просто… приходите.');
  camTo(170); await wait(0.5);
  await photo('ward', 'Утро в палате');
  await fadeOut(1);
}

// ---------------- ГЛАВА 3. БЕЛАЯ ----------------
async function C3a() {
  scene('school', {}, { cam: 0 }); mus('lullaby'); warm('teacher'); amb(['wind', 'creep']);
  act(M, { x: 40, dir: 1, prop: 'torch' }); act(SA, { x: 20, dir: 1 });
  S.e.torch = { x: 46, y: 118, r: 170, c: '#eef4ff', i: 1, cone: { a: 0.08, s: 0.34 } };
  await fadeIn(0.6);
  await title('БЕЛАЯ', 'глава третья', 4);
  await nar('Школа номер сорок. Короткий путь через квартал.');
  await sp(SA, 'soft', 'Я здесь училась. Вон тот кабинет — химия. Я разбила там колбу и сказала, что это Денис.');
  await sp(M, 'sly', 'Он до сих пор не знает?');
  await sp(SA, 'smile', 'Он до сих пор думает, что это правда был он.');
  S.follow = M;
  until(() => { const me = S.actors[M]; if (!me || S.id !== 'school' || !S.e.torch) return true; S.e.torch.x = me.x + 6; return false; });
  walk(SA, 210, { nowait: true }); await walk(M, 230);
  S.e.ghost = 1; sfx('whisper'); glitch(0.3); await wait(0.35); S.e.ghost = 0; flicker(1);
  await sp(SA, 'scared', 'Ты видел? Там, в конце коридора.');
  await sp(M, 'worried', 'Тень. Просто тень.');
  mus(null, 1); await wait(1.2); sfx('knock', 0, 0.5); await wait(1.2);
  await voice('Тихо… Сидим тихо… Они уйдут…', { name: 'Голос из шкафчика', pan: 0.5 });
  await sp(SA, 'surprised', 'Макс, там человек. Там кто-то прячется!');
  mus('stalk', 2);
  const sv = await choose([{ t: 'Подожди. Пусть скажет что-нибудь ещё.' }, { t: 'Осторожно. Я рядом.' }], { time: 7, def: 1 });
  if (sv === 0) await sp(SA, 'worried', 'А если ей страшно? Мы же не знаем, сколько она там сидит.');
  walk(SA, 330, { nowait: true }); await walk(M, 296);
  await sp(SA, 'soft', 'Эй. Мы не заражённые. Можно выходить.');
  await wait(1);
  await voice('Тихо… Сидим тихо… Они уйдут…', { name: 'Голос из шкафчика', pan: 0.3 });
  await sp(SA, 'scared', 'Макс… Слово в слово.');
  hideBox(); face(SA, -1); await dread(1.5);
  act('zs', { ch: 'z', look: 'teacher', x: 356, dir: -1, seed: 1 }); sfx('metal'); await scare({ kind: 'teacher', how: 'side' });
  act(SA, { pose: 'crouch' }); mus('chase', 0.2);
  await sp(SA, 'shout', 'МАКС!', { auto: 0.4 }); hideBox();
  while (!await mash({ need: 16, time: 4.5, hint: 'Оттащи его от Саши!', onTap: () => sfx('hit') })) await lose('Ты не успел. Саша кричала до последнего.', { kind: 'teacher', last: '…' });
  act(SA, { pose: 'stand', x: 300 }); act(M, { x: 340 }); act('zs', { x: 372 });
  sfx('growl'); shake(3);
  await sp(M, 'shout', '…!', { auto: 0.3 });
  sfx('release'); await wait(0.15); sfx('thunk'); act('zs', { pose: 'lie' }); S.decals.push({ x: 366, y: 161, w: 14, h: 2, c: '#5a1418' }); flash('#ffffff', 0.3);
  mus('stalk'); act('arina', { x: 520, dir: -1, pose: 'aim', prop: 'bow' }); camTo(430);
  await sp('arina', 'determined', 'Руки. Чтобы я видела.');
  const v = await choose([{ t: '(Поднять руки)' }, { t: 'Опусти лук. Мы не опасны.' }, { t: '(Встать между ней и Сашей)', trust: 1, mem: 'Саша запомнит это' }], { time: 6, def: 3 });
  if (v === 0) { act(M, { pose: 'up' }); await sp('arina', 'neutral', 'Умный.'); }
  if (v === 1) await sp('arina', 'angry', 'Все так говорят. А потом ночью режут.');
  if (v === 2) { await walk(M, 380); await sp('arina', 'surprised', '…Ладно. Видно.'); }
  if (v === 3) { sfx('release'); sfx('thunk', 0.1); shake(3); await sp('arina', 'angry', 'Я сказала — руки.'); act(M, { pose: 'up' }); }
  await sp('arina', 'determined', 'Укусы есть?');
  await sp(M, 'neutral', 'Нет.'); await sp(SA, 'scared', 'Нет!');
  await sp('arina', 'neutral', 'Запястья. Покажите.');
  act(M, { pose: 'stand' }); act('arina', { pose: 'stand' });
  await sp('arina', 'tired', 'Арина. Тут меня зовут Белая — из-за волос. Мне всё равно.');
  await sp(SA, 'soft', 'Саша. Это Максим. Спасибо тебе.');
  await sp(SA, 'sad', 'Она учительница была. Она там детей прятала.');
  await sp('arina', 'tired', 'Детей там нет. Я проверяла. Значит, спрятала хорошо.');
  await sp('arina', 'neutral', 'Не за что. Ночью тут холодно. У меня костёр за школой.');
  await fadeOut(1);
}
async function C3b() {
  scene('camp', {}, { cam: 20 }); mus('camp'); amb(['fire', 'wind']);
  act('arina', { x: 136, dir: 1, pose: 'sit' }); act(SA, { x: 244, dir: -1, pose: 'sit' }); act(M, { x: 276, dir: -1 });
  await fadeIn(0.8);
  await nar('Первый костёр за три года, у которого можно сидеть, не оглядываясь.');
  const done = await explore({ hot: [
    { id: 'arina', x: 136, label: 'Арина', kind: 'talk', noFace: 1, fn: async () => {
      await sp('arina', 'neutral', 'У меня был брат. Лёва. Младший. Шестнадцать.');
      await sp('arina', 'soft', 'Он всегда спал у двери. Говорил: если кто полезет — я первый услышу.');
      await sp('arina', 'sad', 'Однажды услышал.');
      await sp('arina', 'tired', 'Я тогда ещё не умела стрелять.');
      const v = await choose([{ t: 'Мне жаль.' }, { t: '(Молча подбросить веток в огонь)', mem: 'Арина запомнит это', flag: 'arinaSilence' }]);
      if (v === 0) await sp('arina', 'tired', 'Всем жаль. Ему от этого не теплее.');
      else { sfx('crackle'); await sp('arina', 'soft', 'Спасибо, что не сказал «мне жаль».'); }
    } },
    { id: SA, x: 244, label: 'Саша', kind: 'talk', noFace: 1, fn: async () => {
      await sp(SA, 'sad', 'Она одна. Три года одна, Макс.');
      await sp(SA, 'tired', 'Я бы так не смогла.');
      await sp(M, 'soft', 'Ты и не одна.');
      await sp(SA, 'soft', 'Я знаю. Поэтому и смогла.');
    } },
    { id: 'fire', x: 190, my: 50, label: 'Костёр', kind: 'look', fn: async () => {
      await th('Огонь трещит. Пальцы впервые за долгое время согреваются.');
      await th('Тим любил костры. Говорил, что огонь — это единственный телевизор, который никогда не врёт.');
    } },
    { id: 'go', x: 160, label: 'Урок стрельбы у Арины', kind: 'go', walk: true },
  ] });
  act('arina', { pose: 'stand', prop: 'bow' }); act(M, { x: 168, dir: 1, prop: 'bow' }); face('arina', 1); camTo(200);
  await sp('arina', 'neutral', 'За рекой без лука нечего делать. Шум их зовёт, а стрела — тихая.');
  await sp('arina', 'determined', 'Банки на ящиках. Тяни, жди, пока рука успокоится, отпускай. Не так. Локоть выше.');
  act(M, { pose: 'aim' });
  let ok = false;
  for (let tries = 0; tries < 3 && !ok; tries++) {
    hideBox();
    ok = await aim({ cans: [{ x: 243, y: 140 }, { x: 262, y: 142 }, { x: 214, y: 146 }], ammo: 8, sway: 6, hint: 'Веди прицел, держи — рука успокоится. Отпусти — выстрел.' });
    if (!ok && tries < 2) await sp('arina', 'tired', 'Плохо. Ещё раз. Дыши.');
  }
  act(M, { pose: 'stand', prop: null });
  await sp('arina', ok ? 'soft' : 'sly', ok ? 'Сносно. Брат стрелял хуже.' : 'Ладно. Стрелять буду я.');
  await fadeOut(1);
  sceneE({}); act(SA, { pose: 'lie', x: 250, yo: 0 }); act(M, { x: 290, pose: 'sit', dir: -1, prop: null }); act('arina', { x: 136, pose: 'sit', prop: null });
  await fadeIn(0.8);
  await nar('Саша уснула. Арина смотрит на неё через огонь.');
  await sp('arina', 'soft', 'Она хорошая. Береги её.');
  await sp(M, 'tired', 'Пытаюсь.');
  act('zf', { ch: 'z', x: 332, dir: -1, seed: 4, alpha: 0, yo: -26 }); act('zg', { ch: 'z', x: 40, dir: 1, seed: 2, alpha: 0, yo: -28 });
  await sp('arina', 'neutral', 'Я посторожу. Как брат когда-то сторожил меня.');
  hide('zf'); hide('zg');
  camTo(200); await wait(0.6);
  await photo('camp', 'Костёр у школы');
  await fadeOut(1.2);
  act(SA, { pose: 'stand', x: 230 }); act(M, { pose: 'stand', x: 262 }); act('arina', { pose: 'stand', x: 150, prop: 'bow' });
  await fadeIn(0.6);
  await nar('Утро. Арина гасит костёр снегом.');
  await sp('arina', 'neutral', 'Вам к вышке? Значит, через мост. Мне туда же. Дальше — не знаю.');
  const v = await choose([{ t: 'Пойдём с нами до самой вышки.', flag: 'trustArina', trust: 1 }, { t: 'Дальше моста мы сами. Спасибо за всё.' }]);
  if (v === 0) await sp('arina', 'surprised', '…Посмотрим. Сначала мост.');
  else await sp('arina', 'neutral', 'Как знаете. До моста — вместе.');
  await fadeOut(1);
}

// ---------------- ГЛАВА 4. МОСТ ----------------
async function C4a() {
  scene('river', { lift: 1 }, { cam: 0 }); mus('dread'); amb(['river', 'wind']);
  act(M, { x: 30, dir: 1 }); act(SA, { x: 12, dir: 1 }); act('arina', { x: -6, dir: 1, prop: 'bow' });
  await fadeIn(0.8);
  await title('МОСТ', 'глава четвёртая', 4);
  walk(SA, 84, { nowait: true }); walk('arina', 62, { nowait: true }); await walk(M, 104);
  await nar('Разводной мост поднят. Посреди реки — туман, будто кто-то стёр половину мира.');
  sfx('door'); act('nihat', { x: 172, dir: -1 });
  await sp('nihat', 'determined', 'Стойте там.');
  await sp('nihat', 'surprised', '…Макс?');
  await sp(SA, 'cry', 'Нихат!');
  await sp('nihat', 'soft', 'Я думал, никого не осталось.');
  await sp('nihat', 'neutral', 'Я держу этот мост. Подниму — они не пройдут. Опущу — пройдёте вы.');
  await sp(M, 'neutral', 'Ты с нами?');
  await sp('nihat', 'tired', 'Кто-то должен поднять его обратно.');
  await sp(SA, 'sad', 'Нихат…');
  await sp('nihat', 'neutral', 'Ворот заедает. Крути ты, Макс. Я посмотрю за берегом.');
  await walk(M, 120); face(M, 1); act(M, { pose: 'crouch' });
  hideBox();
  await crank({ turns: 3, cx: 250, cy: 100, hint: 'Крути ворот по кругу!', onP: p => { S.e.lift = 1 - p * 0.5; } });
  // заражённые из тумана
  sfx('growl'); amb(['river', 'horde']); mus('action');
  for (let i = 0; i < 4; i++) act('zr' + i, { ch: 'z', x: -20 - i * 22, dir: 1, seed: i + 1 });
  act(M, { pose: 'stand' }); mutters(['zr0', 'zr1', 'zr2', 'zr3'], ['…кому лишний билетик…', '…я сейчас, я только туда и обратно…', '…не уходи… не уходи…'], 2.6);
  await sp('nihat', 'shout', 'Сзади! С берега!', { auto: 0.8 });
  await sp('arina', 'determined', 'Макс — крути. Я прикрою. Наводи мне, куда бить.', { auto: 1.2 });
  act('arina', { pose: 'aim', x: 80 }); hideBox();
  while (!await aim({ targets: ['zr0', 'zr1', 'zr2', 'zr3'], goal: 60, speed: 9, ammo: 9, sway: 6, hint: 'Ты — Арина. Веди прицел, отпусти — выстрел.' })) {
    await lose('Их было слишком много.'); S.decals = [];
    for (let i = 0; i < 4; i++) act('zr' + i, { ch: 'z', x: -20 - i * 22, dir: 1, seed: i + 1, vis: true, pose: 'stand', walkTo: null });
  }
  act('arina', { pose: 'stand' }); amb(['river', 'wind']);
  act(M, { pose: 'crouch' }); hideBox();
  await crank({ turns: 3, cx: 250, cy: 100, hint: 'Ещё немного — крути!', onP: p => { S.e.lift = 0.5 - p * 0.5; } });
  S.e.lift = 0; sfx('boom'); shake(6); act(M, { pose: 'stand' }); mus('dread');
  await sp('nihat', 'neutral', 'Идите. Быстро.');
  if (!G.flags.trustArina) {
    await sp('arina', 'neutral', 'Я остаюсь. Ему нужен кто-то, кто прикроет, пока он поднимает.');
    await sp(SA, 'sad', 'Арина…');
    await sp('arina', 'soft', 'Иди. Береги его, раз уж он тебя бережёт.');
    act('arina', { x: 196, dir: 1 });
  }
  // переход по мосту
  S.follow = M;
  walk(SA, 320, { nowait: true }); if (G.flags.trustArina) walk('arina', 290, { nowait: true }); await walk(M, 300);
  mus(null, 0.8); await wait(0.6); await voice('Не уходи… не уходи…', { name: 'Голос из тумана', pan: 0.5 });
  hideBox(); await dread(1.3); act('zj', { ch: 'z', x: 352, dir: -1, seed: 4 }); await scare({ kind: 'walker', how: 'side' });
  await comic([
    { x: 6, y: 6, w: 150, h: 80, draw: scenePanel(330, 110, 1.6), cap: 'Из тумана — прямо на Сашу.' },
    { x: 164, y: 6, w: 150, h: 80, draw: CU.eyes, o: { id: SA, emo: 'scared' } },
    { x: 6, y: 94, w: 308, h: 80, draw: CU.bite, cap: 'Я успел. Почти.', dark: 1 },
  ]);
  sfx('gore'); shake(6); sfx('release'); sfx('thunk', 0.1); act('zj', { pose: 'lie' });
  act(SA, { x: 330 }); act(M, { x: 312, dir: 1 });
  await sp(SA, 'scared', 'Макс! Ты цел?!');
  await sp(M, 'pain', 'Цел. Пошли. Не останавливайся.');
  walk(SA, 520, { nowait: true }); if (G.flags.trustArina) walk('arina', 500, { nowait: true }); await walk(M, 540);
  face(M, -1); face(SA, -1); camTo(240);
  sfx('crank'); sfx('chain', 0.3); tween(S.e, 'lift', 1, 5);
  await nar('За спиной поднимается мост. В будке — силуэт Нихата.');
  act('nihat', { x: 172, dir: 1 });
  await wait(1.5);
  await sp('nihat', 'soft', '…', { cam: false, name: 'Нихат кивает' });
  await photo('bridge', 'Нихат в тумане');
  await fadeOut(1.4);
}
async function C4b() {
  scene('camp', {}, { cam: 20 }); mus('horror'); amb(['fire', 'wind', 'creep']);
  act(SA, { x: 244, dir: -1, pose: 'lie' }); act(M, { x: 150, dir: 1, pose: 'sit' });
  if (G.flags.trustArina) act('arina', { x: 120, dir: 1, pose: 'sit', prop: 'bow' });
  await fadeIn(1);
  await nar('Другой берег. Другой костёр. Рука горит.');
  await comic([{ x: 20, y: 14, w: 280, h: 152, draw: CU.bite, cap: 'Под рукавом — полукруг от зубов. Края уже темнеют.' }]);
  G.inf = 0.22; sfx('heart');
  await th('Я знаю, что это значит. Все знают.');
  act(SA, { pose: 'sit' });
  await sp(SA, 'worried', 'Ты не спишь. Рука?', { turn: 1 });
  await th('Показалось. Это Саша. Просто Саша.');
  const v = await choose([{ t: 'Рассказать Саше правду', flag: 'toldBite', trust: 2, mem: 'Саша запомнит это' }, { t: '«Царапина. Об перила.»' }]);
  if (v === 0) {
    await sp(M, 'tired', 'Меня укусили. На мосту. Когда он прыгнул на тебя.');
    await sp(SA, 'scared', 'Покажи.');
    await comic([{ x: 70, y: 24, w: 180, h: 120, draw: CU.eyes, o: { id: SA, emo: 'cry', tears: 1 } }]);
    await sp(SA, 'cry', 'Нет. Нет-нет-нет. Мы дойдём. Там врачи, там… Юля говорила — свет. Значит, и врачи.');
    await sp(M, 'soft', 'Саш.');
    await sp(SA, 'cry', 'Не говори ничего. Просто иди рядом. Сколько получится.');
  } else {
    await sp(M, 'neutral', 'Царапина. Об перила.');
    await sp(SA, 'worried', 'Покажи.');
    await sp(M, 'sly', 'Саш, правда. Ерунда.');
    await sp(SA, 'worried', '…Ладно.');
    await th('Она смотрит на мой рукав чуть дольше, чем нужно.');
  }
  if (G.flags.trustArina) { await sp('arina', 'sad', '…', { name: 'Арина молчит' }); }
  mus(null, 2); await wait(1);
  await th('Они повторяют последнее, что было важно.');
  await th('Интересно, что буду повторять я.');
  await fadeOut(1.4);
}

// ---------------- ГЛАВА 5. МАЯК ----------------
async function C5a() {
  G.inf = Math.max(G.inf, 0.36);
  scene('avenue', {}, { snow: 30, cam: 0 }); mus('stalk'); warm('tim', 'walker'); amb(['wind', 'creep']);
  act(M, { x: 40, dir: 1, limp: 1 }); act(SA, { x: 20, dir: 1 }); if (G.flags.trustArina) act('arina', { x: 4, dir: 1, prop: 'bow' });
  await fadeIn(0.8);
  await title('МАЯК', 'глава пятая', 4);
  await nar('Мёртвый проспект. Вышка уже видна без бинокля.');
  // галлюцинация
  act('timofey', { x: 250, dir: -1, era: 'before', alpha: 0.55 }); sfx('tinnitus'); glitch(0.5); sfx('whisper', 0.4);
  await sp(M, 'surprised', 'Тим?..');
  hide('timofey'); glitch(0.25);
  await sp(SA, 'worried', 'Макс? Там никого нет.');
  await th('Там никого нет.');
  // орда
  for (let i = 0; i < 7; i++) act('zh' + i, { ch: 'z', x: 380 + i * 42 + (i % 2) * 9, dir: -1, seed: i, yo: (i % 3) - 1 });
  camTo(330); sfx('groan'); amb(['horde', 'wind']); mus('horror'); mutters(['zh0', 'zh2', 'zh4', 'zh1', 'zh3'], ['…я скоро буду…', '…ключи… где ключи…', '…алло… алло…', '…мы опаздываем…', '…обними меня…', '…всё будет хорошо…'], 1.3); await wait(2.2);
  await sp(SA, 'scared', 'Их там… Сколько их там?', { cam: false });
  camTo(160);
  act('denis', { x: -20, dir: 1, limp: 0 }); act('nastya', { x: -40, dir: 1 });
  walk('nastya', 70, { nowait: true }); await walk('denis', 96);
  await sp('denis', 'smile', 'Эй. Я же говорил — догоним.');
  await sp(SA, 'cry', 'Денис! Настя!');
  await sp('nastya', 'smile', 'Я даже не забыла дорогу. Почти.');
  await sp('denis', 'determined', 'Видите стадо? Я их уведу. Сигнализации в машинах ещё живые — я проверял.');
  await sp('denis', 'sly', 'Буду героически отвлекать. Громко. Это мой талант, помнишь?');
  const v = await choose([{ t: 'Денис, это самоубийство.' }, { t: 'Только вернись.' }]);
  if (v === 0) await sp('denis', 'soft', 'Нет. Самоубийство — это сидеть и ждать. Я три года ждал.');
  else await sp('denis', 'smile', 'Куда я денусь. Настя без меня ключи потеряет.');
  await sp('nastya', 'worried', 'Я с ним. Не спорь. Мы за вами — к воротам.');
  walk('denis', 0, { run: 1, nowait: true }); walk('nastya', -10, { run: 1, nowait: true });
  await sp(SA, 'determined', 'Прячемся за машинами. Сейчас.');
  await walk(M, 244); act(M, { pose: 'crouch' }); await walk(SA, 224); act(SA, { pose: 'crouch' }); if (G.flags.trustArina) { await walk('arina', 204); act('arina', { pose: 'crouch' }); }
  hide('denis'); hide('nastya');
  for (let i = 0; i < 3; i++) { sceneE({ alarm: i }); sfx('alarm'); await wait(0.8); }
  for (let i = 0; i < 7; i++) walk('zh' + i, -60 - i * 20, { speed: 16 + i, nowait: true });
  hideBox();
  while (!await dodge({ kinds: ['horde'], time: 11, hp: 3, rate: 1.35, hint: 'Стадо идёт мимо. Прячься в просветах!' })) await lose('Они заметили тебя в просвете между машинами.', { how: 'side' });
  for (let i = 0; i < 7; i++) hide('zh' + i);
  sceneE({ alarm: null }); amb(['wind']);
  act(M, { pose: 'stand' }); act(SA, { pose: 'stand' }); if (G.flags.trustArina) act('arina', { pose: 'stand' });
  G.inf = Math.max(G.inf, 0.45);
  await sp(SA, 'determined', 'Ушли. Идём. Идём, Макс.');
  await timEncounter();
  if (G.flags.trustArina) walk('arina', 700, { nowait: true });
  walk(SA, 710, { nowait: true });
  await walkHold({ dir: 1, to: 690, speed: 26, hint: 'Удерживай, чтобы идти' });
  await fadeOut(1.2);
}
async function timEncounter() {
  mus(null, 2); hideBox(); await wait(1.2); sfx('pttfar', 0, 0.4); await wait(1.6);
  await sp(SA, 'scared', 'Это уже не из рации. Это рядом.');
  act('timz', { ch: 'timofey', era: 'before', x: 470, dir: 1, sick: 2, blood: 1, limp: 1 });
  walk(SA, 372, { nowait: true }); if (G.flags.trustArina) walk('arina', 340, { nowait: true });
  await walkHold({ dir: 1, to: 398, speed: 20, hint: 'Удерживай, чтобы идти на звук' }); S.follow = null; camTo(430);
  sfx('pttfar', 0, 0.3); await wait(1.4);
  await nar('Красная куртка. Он стоит лицом к машине и нажимает на что-то у себя на груди. Раз. Два. Пауза. Раз. Два.');
  await sp(M, 'scared', '…Тим?');
  await wait(1.2); face('timz', -1); await wait(1);
  await comic([{ x: 60, y: 8, w: 200, h: 164, draw: CU.timFace, hold: 1.8 }]);
  await sp(SA, 'cry', 'Нет. Нет-нет-нет. Нет.');
  mus('sad', 3);
  await say('voice', 'Третий… канал… не… перепутайте…', { name: 'Тимофей' });
  await sp(SA, 'cry', 'Он шёл за нами? Всё это время?');
  await th('Не за нами. На щелчки.');
  await th('Каждый вечер. В девять. Два раза. Я сам его звал.');
  await th('Тысячу девяносто шесть вечеров.');
  walk('timz', 440, { speed: 9, nowait: true });
  const v = await choose([{ t: 'Тим. Это я. Это Макс.' }, { t: '(Поднять руки и стоять)' }]);
  if (v === 0) await sp(M, 'cry', 'Тим. Это Макс. Мы здесь. Мы все живы, слышишь? Ты всех вывез.');
  S.actors.timz.walkTo = null; S.actors.timz.pose = 'stand';
  await say('voice', 'Нажми… ещё раз… чтобы кто-то… был на линии…', { name: 'Тимофей' });
  hideBox(); mus(null, 2.5); await wait(1.2);
  await clicks({ hint: 'Нажми — «я здесь»' });
  await wait(1); sfx('pttfar', 0, 0.2); await wait(1.6);
  await nar('Он останавливается. Опускает голову набок. Слушает.');
  await sp(SA, 'cry', 'Макс. Мы не можем его так оставить.');
  const opts = [{ t: '(Сделать это самому)', v: 'self' }]; if (G.flags.trustArina) opts.push({ t: 'Арина… Пожалуйста.', v: 'arina' }); opts.push({ t: '(Уйти. Пусть слушает)', v: 'leave' });
  const w = await choose(opts);
  if (w === 'leave') {
    G.flags.timLeft = true; await sp(M, 'cry', 'Не могу. Саш, я не могу.');
    await sp(SA, 'cry', '…Я тоже.'); hideBox(); await wait(0.8); sfx('pttfar', 0, 0.3); await wait(2.2); sfx('pttfar', 0, 0.3); await wait(1.6);
  } else {
    G.flags.timFreed = true;
    if (w === 'self') { await walk(M, 418, { speed: 14 }); await sp(M, 'cry', 'Я здесь, Тим. Я на линии. Можешь отпустить кнопку.'); }
    else { await sp('arina', 'sad', '…Отвернись.'); act('arina', { pose: 'aim' }); await wait(0.8); }
    hideBox(); (async () => { await whistle(0, { g: 0.07, tempo: 0.6 }); await whistle(1, { g: 0.06, tempo: 0.55 }); })();
    if (w === 'self') await hold({ time: 5, decay: 0.4, hint: 'Удерживай', x: 160, y: 96, onV: q => { S.fade = S.fadeT = q * 0.96; } }); else await fade(1, 0.25);
    S.fade = S.fadeT = 1; AU.hush(4, 0); sfx(w === 'self' ? 'thunk' : 'release'); await wait(3.6);
    act('timz', { pose: 'lie', x: 448 }); act(M, { x: 418, dir: 1, pose: 'crouch' }); act(SA, { x: 480, dir: -1, pose: 'crouch' }); if (G.flags.trustArina) act('arina', { x: 372, pose: 'stand' });
    mus('sad', 3); await fade(0, 0.4);
    await nar('Он не сопротивлялся.');
    await sp(M, 'cry', 'Кнопка и правда западает. Он её всё время держал.');
    await sp(SA, 'cry', 'Тим… Я распечатала. Слышишь? Я её распечатала.');
    await nar('Саша кладёт ему в карман фотографию. Гараж. Семь человек у машины. Все улыбаются.');
    await wait(1.2); act(M, { pose: 'stand' }); act(SA, { pose: 'stand' });
  }
  await th('Вот, значит, что остаётся последним. Не имя. Не лицо. То, что ты кому-то обещал.');
  hideBox(); mus('snow', 3); act(M, { pose: 'stand', dir: 1 });
}
async function C5b() {
  G.inf = Math.max(G.inf, 0.45);
  scene('gate', { gate: 0 }, { snow: 20, cam: 0 }); mus('dread'); amb(['wind', 'hum']);
  act(M, { x: 40, dir: 1, limp: 1 }); act(SA, { x: 66, dir: 1 }); if (G.flags.trustArina) act('arina', { x: 20, dir: 1, prop: 'bow' });
  act('guard', { x: 300, yo: -88, dir: -1 }); act('yulia', { x: 250, yo: -88, dir: -1 });
  await fadeIn(1);
  walk(SA, 196, { nowait: true }); if (G.flags.trustArina) walk('arina', 150, { nowait: true }); await walk(M, 172);
  await sp('guard', 'determined', 'Стоять! Кто такие?');
  await sp('yulia', 'surprised', '…Саша?');
  await sp('yulia', 'cry', 'Саша! Максим! Откройте! Открывайте ворота!');
  sfx('chain'); sfx('metal', 0.4); tween(S.e, 'gate', 1, 3); mus('hope');
  await wait(1.2); sceneE({ lamps: true }); sfx('swell');
  hide('yulia'); act('yulia', { x: 240, yo: 0, dir: -1 });
  await sp('yulia', 'cry', 'Я выходила в эфир каждый вечер. Почти тысячу вечеров. Я думала, говорю в пустоту.');
  await sp(SA, 'cry', 'Мы слышали. Один раз. Этого хватило.');
  await sp('yulia', 'smile', 'Наушники до сих пор не снимаю. Привычка.');
  // Денис
  act('denis', { x: -20, dir: 1, limp: 1, blood: 1 }); act('nastya', { x: -44, dir: 1 });
  walk('nastya', 96, { nowait: true }); await walk('denis', 120);
  await sp('denis', 'pain', 'Говорил же… догоним.');
  await sp('nastya', 'scared', 'Его порезало стеклом у машины. Глубоко. Кровь не останавливается.');
  if (G.flags.keptPills) {
    await sp(M, 'determined', 'Держи. Две ампулы. Из больницы.');
    await sp('denis', 'surprised', 'Ты… оставил? Ну ты и жмот, Макс.');
    await sp('denis', 'soft', 'Спасибо.');
    G.flags.denisOk = true;
  } else {
    if (G.flags.bandage) { await sp(M, 'determined', 'Бинты. Из подвала. Держи крепче.'); }
    await sp('yulia', 'worried', 'Внутри посмотрим. Быстро, несите его!');
  }
  // карантин
  await fadeOut(1);
  act('guard', { x: 300, yo: 0, dir: -1 }); hide('denis'); hide('nastya'); act(M, { x: 250, dir: 1 }); act(SA, { x: 224, dir: 1 }); act('yulia', { x: 196, dir: 1 }); camTo(260);
  if (G.flags.trustArina) act('arina', { x: 170, dir: 1 });
  mus(null); amb(['wind']);
  await fadeIn(0.8);
  await sp('guard', 'neutral', 'Новенькие — к осмотру. По одному.');
  await sp('guard', 'determined', 'Рукава.');
  await th('…');
  await sp('guard', 'angry', 'Рукава, я сказал.');
  await choose([{ t: '(Закатать рукав)' }]);
  await comic([{ x: 20, y: 14, w: 280, h: 152, draw: CU.bite }]);
  sfx('tinnitus'); G.inf = 0.55;
  await sp('yulia', 'cry', 'Макс…');
  await sp('guard', 'tired', 'Укушенный за стену не входит. Правило. Без исключений. Мне жаль.');
  mus('sad');
  if (G.flags.toldBite) await sp(SA, 'cry', 'Ты сказал мне ещё у моста. И я всё равно надеялась, что…');
  else await sp(SA, 'cry', 'Я знала. С моста. Я просто… хотела ещё немного.');
  await comic([{ x: 50, y: 10, w: 220, h: 160, draw: CU.glasses, cap: 'Её очки опять съехали. Как всегда.' }]);
  await nar('Я поправляю их. Как сотни раз до этого.');
  await comic([{ x: 50, y: 10, w: 220, h: 160, draw: CU.radioHand, cap: 'Рация Тима. Третий канал.' }]);
  await sp(M, 'soft', 'Вторая у тебя. Значит, не потеряемся.');
  const v = await choose([{ t: 'Береги их.' }, { t: 'Спасибо, что дошла со мной.' }, { t: '(Ничего не говорить. Улыбнуться.)' }]);
  if (v === 0) await sp(SA, 'cry', 'Это ты нас берёг. Всю дорогу.');
  if (v === 1) await sp(SA, 'cry', 'Это ты дошёл. Я просто шла рядом.');
  if (v === 2) await sp(SA, 'cry', '…Дурак. Даже сейчас.');
  if (G.flags.trustArina) await sp('arina', 'sad', 'Я посторожу её. Обещаю.');
  camTo(240); await wait(0.5);
  await photo('gate', 'Свет над стеной');
  await fadeOut(1.4);
}
async function C5c() {
  G.inf = 0.6;
  scene('fog', { white: 0 }, { cam: 200 }); mus('sad'); amb(['wind']);
  act(M, { x: 470, dir: -1, limp: 1 });
  await fadeIn(1.2);
  await nar('Туман начинается сразу за стеной.');
  until(() => { const me = S.actors[M]; if (!me || S.id !== 'fog') return true; S.e.white = clamp((330 - me.x) / 250, 0, 1) * 0.92; G.inf = 0.6 * (1 - S.e.white); return false; });
  const go = (to, sp_ = 17) => { hideBox(); return walkHold({ dir: -1, to, speed: sp_, hint: 'Удерживай, чтобы идти' }); };
  const R_ = (t, o) => say('radio', t, Object.assign({ name: 'Саша', cam: false }, o || {}));
  await go(415); sfx('ptt');
  await R_('Макс. Ты слышишь?');
  await choose(['Слышу.', 'Слышу. Не плачь.']);
  await R_('Юля говорит, рация добивает на пять километров. Значит, ещё пять километров мы идём вместе.');
  memo('garage'); await go(355);
  await R_('Расскажи, что видишь.');
  await choose(['Снег. Деревья. Красиво.', 'Ничего. Белое всё.']);
  await R_('А я на вышке. Отсюда видно туман. Он светится.');
  memo('camp'); await go(290, 15);
  await R_('Ты помнишь, как мы на крыше стояли? Ты сказал: сорок километров.');
  await choose(['Пом…ню. Дос…ка.', 'С…рок. Да.']);
  await R_('…Макс. У тебя голос другой.');
  memo('roof'); await go(235, 13);
  await R_('Не говори, если трудно. Просто щёлкни. Два раза. Я пойму.');
  await choose(['…', '……', 'Са…']);
  hideBox(); await clicks({ hint: '«я здесь»' });
  await R_('Я слышу. Ты здесь.');
  await R_('Давай так. Каждый вечер. В девять. Я буду говорить, а ты щёлкай. Договорились?', { slow: 1 });
  hideBox(); await clicks({ hint: '' });
  mus(null, 3); await go(196, 11);
  await R_('Спокойной… ш-ш… Макс… ш-ш-ш…', { slow: 1 });
  hideBox(); sfx('cutoff'); amb(['wind']); await wait(1.6);
  await th('Свист. Кто-то свистит. А. Это я.');
  // мелодия Тима звучит, пока игрок идёт, — и впервые доходит до конца
  let k = 0; const N = AU.notes;
  hideBox(); await walkHold({ dir: -1, to: 70, speed: 11, hint: '', onX: x => { while (k < N && x < 194 - k * (122 / N)) AU.themeNote(k++, 'whistle', { g: 0.13 }); } });
  S.e.white = 1; G.inf = 0; await wait(1.4);
  await th('Тим. Я вспомнил, чем она кончается.');
  hideBox(); await wait(1.6); await fadeOut(0.4); amb([]); await wait(1);
}

// ---------------- ЭПИЛОГ ----------------
async function denisNight() {
  const ok = G.flags.denisOk;
  scene('ward'); mus(null, 1); amb(['room', 'wind']);
  act('denis', { x: 226, yo: -44, pose: 'lie', dir: -1, sick: 1 }); act('nastya', { x: 176, dir: 1 }); act(SA, { x: 146, dir: 1 });
  await fadeIn(0.7);
  await nar('Лазарет за стеной. Третья ночь.');
  await sp('denis', 'tired', 'Чего так тихо? Пошумите кто-нибудь.');
  await sp(SA, 'soft', 'У нас за шум ты отвечаешь.');
  await sp('denis', 'smile', 'Я в отпуске.');
  if (!ok) await sp(SA, 'sad', 'Лекарств нет. Юля обошла всех. Двух ампул хватило бы.', { name: 'Саша (про себя)' });
  await sp('denis', 'soft', 'Насть. Посчитай мне. Как в больнице.');
  await sp('nastya', 'cry', 'Раз. Два. Три…'); mus('sad', 4);
  hideBox(); await fade(0.8, 0.6); await wait(0.5); await fade(0, 0.6);
  await sp('nastya', 'soft', 'Пятьдесят восемь. Пятьдесят девять. Пятьдесят…');
  await sp('denis', 'smile', 'Шестьдесят.');
  await sp('nastya', 'soft', 'Шестьдесят. Шестьдесят один…');
  await sp('nastya', 'tired', 'Семьдесят семь. Семьдесят восемь. Семьдесят девять. Семьдесят…');
  if (ok) {
    hideBox(); await wait(2.6);
    await sp('denis', 'sly', 'Восемьдесят. Куда ты без меня.');
    mus('hope', 2); await sp('nastya', 'cry', 'Дурак. Я чуть с ума не сошла.');
    await sp('denis', 'laugh', 'Две ампулы, Насть. Макс, жмот, две ампулы оставил. Я ему ещё спасибо не сказал как следует.');
    await fadeOut(0.6); return;
  }
  mus(null, 3); hideBox(); await wait(3);
  await sp('nastya', 'worried', 'Денис. Я сбилась.');
  hideBox(); act('denis', { emo: 'closed' }); await wait(3.2);
  await sp('nastya', 'cry', 'Денис, я сбилась. Подскажи.');
  hideBox(); AU.hush(5, 0.15); await wait(4.6);
  await sp(SA, 'cry', '…Восемьдесят.');
  await sp('nastya', 'cry', 'Восемьдесят.');
  await wait(0.8);
  await sp('nastya', 'cry', 'Восемьдесят один.');
  await fadeOut(0.35); await wait(0.6);
  await nar('Она досчитала до ста. Первый раз в жизни.');
  hideBox(); await wait(1);
}
async function EP() {
  G.inf = 0;
  await denisNight();
  scene('room'); mus('snow'); amb(['room', 'wind']);
  act(SA, { x: 200, dir: 1, pose: 'sit' });
  await fadeIn(1);
  await title('ЭПИЛОГ', 'третий канал', 4.2);
  await comic([{ x: 100, y: 30, w: 120, h: 120, draw: CU.clock, cap: '21:00. Каждый вечер.' }]);
  await sp(SA, 'soft', 'Третий канал. Спокойной ночи, Макс.');
  sfx('static'); await wait(1.5); const ok = G.flags.denisOk;
  const days = [
    ok ? ['День 12', 'Денис чинил генератор и уронил ключ в колодец. Все смеялись. Впервые.', 'smile'] : ['День 12', 'Настя больше не считает вслух. А у нас без Дениса очень тихо, Макс. Он бы это ненавидел.', 'sad'],
    ok ? ['День 87', 'Настя учит детей считать до ста. Сама сбилась на шестидесяти. Денис заорал ответ через весь двор.', 'soft'] : ['День 87', 'Настя учит детей считать до ста. На восьмидесяти всегда останавливается. Дети подсказывают.', 'soft'],
    ['День 203', 'Торговцы принесли записку от Нихата. «Мост держится». Одно слово он подчеркнул дважды.', 'tired'],
    ['День 365', 'Год. Я всё ещё ставлю палочки. Спокойной ночи, Макс.', 'sad'],
  ];
  for (const [d, t, emo] of days) {
    await fadeOut(1.4); cap(d, { dark: 1, x: 38, y: 6 }); await fadeIn(1.4);
    await sp(SA, emo, t); sfx('static'); await wait(1.2);
  }
  cap(null);
  mus(null, 3); amb(['room']);
  hideBox(); await wait(2.6);
  await sp(SA, 'tired', '…Ты там?');
  hideBox(); await wait(3.4);
  await sp(SA, 'sad', 'Ладно. До завтра.');
  hideBox(); await wait(2.2);
  sfx('pttfar'); flash('#7affa0', 0.1); await wait(1.8);
  act(SA, { pose: 'stand' });
  await sp(SA, 'surprised', '…');
  await sp(SA, 'cry', 'Макс?');
  hideBox(); await wait(1.6);
  await whistle(3, { radio: 1, g: 0.17, tempo: 0.62 });
  await wait(1.4);
  await sp(SA, 'cry', 'Конец. Это же конец мелодии.');
  await photo('ep', 'Щелчок');
  hideBox(); mus('hope', 4); await wait(3);
  await fadeOut(0.6);
  scene('fog', { white: 0 }, { cam: 100 }); S.dark = 0.55; S.e.amb = '#3a4260'; mus(null, 3); amb(['wind']); act(M, { x: 262, dir: -1, noeyes: 1 }); S.snow = 40;
  S.e.extraLights = [{ x: 260, y: 116, r: 16, c: '#7affa0', i: 0.8 }];
  await fadeIn(0.5); await wait(2.6); sfx('ptt'); sfx('ptt', 0.42); await wait(3.4);
  await fadeOut(0.5); mus('hope', 3);
  // судьбы
  const tr = G.trust, f = G.flags;
  const fates = [
    ['maxim', 'Максим', 'Ушёл в туман. Каждый вечер в 21:00 на третьем канале — два щелчка. Саша не спрашивает, кто их нажимает.', 'soft'],
    ['sasha', 'Саша', tr >= 4 ? 'Ведёт ночной эфир для тех, кто ещё идёт. Говорит: «Вы не одни». Теперь она в это верит.' : tr >= 2 ? 'Осталась на Маяке. Ставит палочки на стене. Счёт уже давно перевалил за тысячу.' : 'Живёт за стеной. Говорит мало. Каждый вечер в девять поднимается на вышку одна.', tr >= 4 ? 'smile' : 'sad'],
    ['denis', 'Денис', f.denisOk ? 'Рана зажила. Чинит машины у стены и до сих пор громче всех.' : 'Умер на третью ночь. Антибиотиков не хватило двух ампул. Насчитал с Настей до семидесяти девяти.', f.denisOk ? 'laugh' : 'closed'],
    ['nastya', 'Настя', f.denisOk ? 'Учит детей читать. Всё ещё забывает, какой сегодня день, — но помнит каждого по имени.' : 'Посадила дерево под окном лазарета. Земля там не такая твёрдая.', f.denisOk ? 'smile' : 'sad'],
    ['nihat', 'Нихат', 'Держит мост. Торговцы говорят: в будке по ночам горит свет.', 'neutral'],
    ['arina', 'Арина', f.trustArina ? 'Осталась на Маяке. Спит у двери Сашиной комнаты — как когда-то брат у её двери.' : 'Осталась с Нихатом у моста. Вдвоём — не так страшно поднимать его обратно.', f.trustArina ? 'soft' : 'neutral'],
    ['yulia', 'Юля', 'Отдала свой эфир Саше. Говорит, что наговорилась в пустоту на всю жизнь.', 'smile'],
    ['timofey', 'Тимофей', f.timLeft ? 'Остался на проспекте. Торговцы обходят то место: говорят, там кто-то всё время щёлкает рацией.' : 'Три года шёл на щелчки. Больше ему никуда идти не нужно. В кармане у него — фотография.', 'smile'],
  ];
  const nPh = PHOTOS.filter(([id]) => SAVE.photos[id]).length;
  const stats = `Доверие Саши: ${tr} · Антибиотики: ${f.keptPills ? 'две ампулы оставлены' : 'всё отдано Насте'} · Укус: ${f.toldBite ? 'рассказал' : 'скрыл'} · Фотографий: ${nPh}/${PHOTOS.length}`;
  scene('black'); S.fade = 0;
  showEnding(fates.map(([id, n, t, e]) => [id, n, t, e]), stats);
}

const SEG = [
  { ch: 0, fn: P1 }, { ch: 0, fn: P2 },
  { ch: 1, fn: C1a }, { ch: 1, fn: C1b },
  { ch: 2, fn: C2a }, { ch: 2, fn: C2b }, { ch: 2, fn: C2c }, { ch: 2, fn: C2d },
  { ch: 3, fn: C3a }, { ch: 3, fn: C3b },
  { ch: 4, fn: C4a }, { ch: 4, fn: C4b },
  { ch: 5, fn: C5a }, { ch: 5, fn: C5b, }, { ch: 6, fn: EP, pre: () => { G.flags = { keptPills: 1, trustArina: 1, denisOk: 1 }; G.trust = 3; } },
];
// C5c (туман) — часть главы 5, вставляем перед эпилогом
SEG.splice(14, 0, { ch: 5, fn: C5c });
SEG[15].pre = () => { G.flags = { keptPills: 1, trustArina: 1, denisOk: 1 }; G.trust = 3; };
CHAPTERS[6].seg = 15;
for (const c of [3, 4, 5]) { const s = SEG[CHAPTERS[c].seg]; s.pre = () => { G.flags = { bandage: 1, trustArina: c > 3 ? 1 : 0 }; G.trust = 2; G.inf = c === 5 ? 0.36 : 0; }; }

boot();
