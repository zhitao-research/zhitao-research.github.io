const filters = document.querySelector('.filters');
if (filters) {
  const { role, topic } = filters.elements;
  const groups = [...document.querySelectorAll('.year-group')];
  const index = document.querySelector('.year-index');
  function filterPapers() {
    let count = 0;
    for (const group of groups) {
      let visible = 0;
      for (const paper of group.querySelectorAll('.pub')) {
        paper.hidden = (role.value && paper.dataset.role !== role.value) ||
          (topic.value && paper.dataset.topic !== topic.value);
        if (!paper.hidden) visible++;
      }
      group.hidden = !visible;
      index.querySelector('a[href="#' + group.id + '"]').hidden = !visible;
      count += visible;
    }
    index.hidden = !count;
    filters.querySelector('output').textContent = document.documentElement.lang === 'zh-CN'
      ? '共 ' + count + ' 篇' : count + (count === 1 ? ' publication' : ' publications');
    filters.querySelector('button').disabled = !(role.value || topic.value);
  }
  filters.hidden = false;
  filters.addEventListener('change', filterPapers);
  filters.addEventListener('reset', () => requestAnimationFrame(filterPapers));
  window.addEventListener('pageshow', filterPapers);
  filterPapers();
}

for (const details of document.querySelectorAll('.more-papers')) {
  const end = details.querySelector('.collapse');
  end.hidden = false;
  end.addEventListener('click', () => {
    details.open = false;
    const start = details.querySelector('summary');
    start.focus({preventScroll:true});
    start.scrollIntoView({block:'center'});
  });
}

const viewer = document.querySelector('.viewer');
if (viewer?.showModal) {
  for (const link of document.querySelectorAll('.figure-link')) {
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = viewer.querySelector('img');
      image.alt = link.querySelector('img').alt;
      image.src = link.href;
      viewer.querySelector('h2').textContent = link.closest('article').querySelector('h3').textContent;
      viewer.querySelector('#figure-caption').textContent = image.alt;
      viewer.querySelector('.read-paper').href = link.closest('article').querySelector('.read-paper').href;
      viewer.querySelector('.full-image').href = link.href;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
}
