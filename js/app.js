import { COMMON_FLOW } from './common-rules.js';
import { CHARACTERS } from '../characters/index.js';

// 註冊 Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.error);
}

let activeChar = CHARACTERS[0];
let activeFlow = buildFlow(activeChar);
let state = createInitialState();
let history = [];

// 建立初始狀態（集中管理，方便重置）
function createInitialState() {
  return {
    node: 'start',
    atkCount: 0,
    lastAtkTag: null,   // 單選/互斥標籤（例如劍聖：'swift' / 'gale'）
    lastAtkTags: [],    // 複選標籤陣列（例如弓之女神：['thunder', 'precision']）
    usedSkills: [],     // 記錄本回合已發動過的技能 ID
    skillLabels: {}     // 記錄技能 ID 對應的中文顯示名稱
  };
}

// 合併通用規則與角色專屬覆寫
function buildFlow(character) {
  return {
    ...COMMON_FLOW,
    ...(character.flowOverrides || {})
  };
}

// 初始化角色下拉選單
const charSelect = document.getElementById('char-select');
CHARACTERS.forEach((char) => {
  const opt = document.createElement('option');
  opt.value = char.id;
  opt.textContent = char.name;
  charSelect.appendChild(opt);
});

charSelect.addEventListener('change', (e) => {
  const found = CHARACTERS.find((c) => c.id === e.target.value);
  if (!found) return;
  activeChar = found;
  activeFlow = buildFlow(activeChar);
  restart();
});

function render() {
  const current = activeFlow[state.node];
  // 支援動態 title 函式
  document.getElementById('title').textContent =
    typeof current.title === 'function' ? current.title(state) : current.title;
  document.getElementById('desc').textContent =
    typeof current.desc === 'function' ? current.desc(state) : current.desc;
  document.getElementById('atk-count').textContent = `本回合主動攻擊次數：${state.atkCount}`;
  document.getElementById('step-count').textContent = `步驟：${history.length + 1}`;
  document.getElementById('undo-btn').disabled = history.length === 0;

  const optionsEl = document.getElementById('options');
  optionsEl.innerHTML = '';

  // 支援動態 options（依 state 決定顯示哪些按鈕）
  const rawOptions = typeof current.options === 'function' ? current.options(state) : current.options;

  rawOptions.forEach((opt) => {
    const row = document.createElement('div');
    row.className = 'option-row';

    const btn = document.createElement('button');
    btn.className = 'btn-option';

    // 檢查此技能本回合是否已使用過
    const isAlreadyUsed = opt.oncePerTurn && state.usedSkills.includes(opt.useSkill);

    // 記錄這顆按鈕下方勾選框的狀態
    let selectedTag = null;
    let selectedTags = [];

    if (isAlreadyUsed) {
      btn.textContent = `${opt.label}（本回合已使用）`;
      btn.disabled = true;
      btn.style.opacity = '0.45';
      btn.style.cursor = 'not-allowed';
      row.appendChild(btn);
    } else {
      btn.textContent = opt.label;
      btn.onclick = () => choose(opt, selectedTag, selectedTags);
      row.appendChild(btn);

      // 1. 互斥勾選框（例如劍聖：疾風技 / 烈風技）
      if (opt.exclusiveTags && opt.exclusiveTags.length > 0) {
        const tagBox = document.createElement('div');
        tagBox.className = 'tag-checkboxes';
        const checkboxes = [];

        opt.exclusiveTags.forEach((tag) => {
          const label = document.createElement('label');
          label.className = 'tag-label';

          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = tag.id;
          checkboxes.push(cb);

          cb.addEventListener('change', () => {
            if (cb.checked) {
              checkboxes.forEach((other) => {
                if (other !== cb) other.checked = false;
              });
              selectedTag = tag.id;
            } else {
              selectedTag = null;
            }
          });

          const text = document.createElement('span');
          text.textContent = tag.label;
          label.appendChild(cb);
          label.appendChild(text);
          tagBox.appendChild(label);
        });

        row.appendChild(tagBox);
      }

      // 2. 可複選勾選框（例如弓之女神：閃電箭 / 精準射擊）
      if (opt.multiTags && opt.multiTags.length > 0) {
        const tagBox = document.createElement('div');
        tagBox.className = 'tag-checkboxes';

        opt.multiTags.forEach((tag) => {
          const label = document.createElement('label');
          label.className = 'tag-label';

          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = tag.id;

          cb.addEventListener('change', () => {
            if (cb.checked) {
              if (!selectedTags.includes(tag.id)) selectedTags.push(tag.id);
            } else {
              selectedTags = selectedTags.filter((id) => id !== tag.id);
            }
          });

          const text = document.createElement('span');
          text.textContent = tag.label;
          label.appendChild(cb);
          label.appendChild(text);
          tagBox.appendChild(label);
        });

        row.appendChild(tagBox);
      }
    }

    optionsEl.appendChild(row);
  });

  // 渲染「本回合已使用技能」標籤清單
  const usedSkillsEl = document.getElementById('used-skills-list');
  usedSkillsEl.innerHTML = '';
  if (state.usedSkills.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'skill-empty';
    empty.textContent = '尚無';
    usedSkillsEl.appendChild(empty);
  } else {
    state.usedSkills.forEach((skillId) => {
      const tag = document.createElement('span');
      tag.className = 'skill-tag';
      tag.textContent = state.skillLabels[skillId] || skillId;
      usedSkillsEl.appendChild(tag);
    });
  }
}

function choose(opt, selectedTag, selectedTags = []) {
  // 深拷貝陣列與物件，確保「上一步」能正確還原
  history.push({
    ...state,
    lastAtkTags: [...state.lastAtkTags],
    usedSkills: [...state.usedSkills],
    skillLabels: { ...state.skillLabels }
  });

  const nextUsedSkills = [...state.usedSkills];
  const nextSkillLabels = { ...state.skillLabels };

  if (opt.useSkill && !nextUsedSkills.includes(opt.useSkill)) {
    nextUsedSkills.push(opt.useSkill);
    nextSkillLabels[opt.useSkill] = opt.skillLabel || opt.useSkill;
  }

  // 支援動態 next 函式（可依據 state、互斥 selectedTag、複選 selectedTags 決定下一頁）
  const nextNode =
    typeof opt.next === 'function' ? opt.next(state, selectedTag, selectedTags) : opt.next;

  state = {
    node: nextNode,
    atkCount: state.atkCount + (opt.addAtk ? 1 : 0),
    lastAtkTag: opt.addAtk ? selectedTag : state.lastAtkTag,
    lastAtkTags: opt.addAtk ? [...selectedTags] : state.lastAtkTags,
    usedSkills: nextUsedSkills,
    skillLabels: nextSkillLabels
  };
  render();
}

function undo() {
  if (history.length === 0) return;
  state = history.pop();
  render();
}

function restart() {
  history = [];
  state = createInitialState();
  render();
}

document.getElementById('undo-btn').addEventListener('click', undo);
document.getElementById('reset-btn').addEventListener('click', restart);

render();
