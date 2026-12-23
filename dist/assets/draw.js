(() => {
  const card = document.querySelector('#research-draw');
  const button = card.querySelector('button');
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  const key = 'zhitao.research-draw.v1';
  const prizes = [
    { id: 'grand',
      zh: ['特等奖', '愿你多年的追问，换来一个让同行重新看世界的发现。'],
      en: ['Grand prize', 'May the question you’ve pursued for years lead to a discovery that changes how your field sees the world.'] },
    { id: 'first',
      zh: ['一等奖', '愿你收到的下一封编辑部来信，开头就是“We are pleased to accept…”'],
      en: ['First prize', 'May the next email from your editor begin with “We are pleased to accept…”'] },
    { id: 'second',
      zh: ['二等奖', '愿你基金高中，想做了很久的研究终于可以开题。'],
      en: ['Second prize', 'May your grant come through so you can finally start the study you’ve been dreaming of.'] },
    { id: 'third',
      zh: ['三等奖', '愿你的代码一次跑通，合上电脑时还赶得上晚霞。'],
      en: ['Third prize', 'May your code run on the first try, with time to close your laptop and catch the sunset.'] },
    { id: 'participation',
      zh: ['参与奖', '经同行评议，一致同意你今天奖励自己一份喜欢的甜品！'],
      en: ['Participation prize', 'After careful peer review, the unanimous recommendation is to treat yourself to your favorite dessert today!'] }
  ];
  // Each prize has one equal slot. Store only its ID so both languages share the draw.
  let result;
  function previousDraw() {
    try {
      const id = sessionStorage.getItem(key);
      return prizes.find(prize => prize.id === id);
    } catch {
      return result;
    }
  }
  function reveal(prize) {
    result = prize;
    const [tier, wish] = prize[language];
    card.querySelector('.eyebrow span').textContent = tier;
    card.querySelector('h2').textContent = wish;
    button.disabled = true;
    button.textContent = language === 'zh' ? '本次已抽签' : 'Wish drawn';
    card.querySelector('#draw-rule').textContent = language === 'zh' ? '下次来访，再抽一签。' : 'Come back for another wish on your next visit.';
    card.classList.add('drawn');
  }
  function restore() {
    const saved = previousDraw();
    if (saved && saved !== result) reveal(saved);
  }
  button.addEventListener('click', () => {
    restore();
    if (result) return;
    const prize = prizes[Math.floor(Math.random() * prizes.length)];
    try {
      sessionStorage.setItem(key, prize.id);
    } catch {
      // With storage disabled, the in-memory result still prevents repeated clicks.
    }
    reveal(prize);
    card.classList.add('revealing');
  });
  restore();
  window.addEventListener('pageshow', restore);
  card.hidden = false;
})();
