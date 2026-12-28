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
    usedSkills: [], // 記錄本回合已發動過的技能 ID（通用於所有角色）
    skillLabels: {} // 記錄技能 ID 對應的中文顯示名稱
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
  document.getElementById('title').textContent = current.title;
  document.getElementById('desc').textContent =
    typeof current.desc === 'function' ? current.desc(state) : current.desc;
  document.getElementById('atk-count').textContent = `本回合主動攻擊次數：${state.atkCount}`;
  document.getElementById('step-count').textContent = `步驟：${history.length + 1}`;
  document.getElementById('undo-btn').disabled = history.length === 0;

  const optionsEl = document.getElementById('options');
  optionsEl.innerHTML = '';

  current.options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'btn-option';

    // 檢查此技能本回合是否已使用過
    const isAlreadyUsed = opt.oncePerTurn && state.usedSkills.includes(opt.useSkill);

    if (isAlreadyUsed) {
      btn.textContent = `${opt.label}（本回合已使用）`;
      btn.disabled = true;
      btn.style.opacity = '0.45';
      btn.style.cursor = 'not-allowed';
    } else {
      btn.textContent = opt.label;
      btn.onclick = () => choose(opt);
    }

    optionsEl.appendChild(btn);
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

function choose(opt) {
  // 深拷貝陣列與物件，確保「上一步」能正確還原
  history.push({
    ...state,
    usedSkills: [...state.usedSkills],
    skillLabels: { ...state.skillLabels }
  });

  const nextUsedSkills = [...state.usedSkills];
  const nextSkillLabels = { ...state.skillLabels };

  if (opt.useSkill && !nextUsedSkills.includes(opt.useSkill)) {
    nextUsedSkills.push(opt.useSkill);
    nextSkillLabels[opt.useSkill] = opt.skillLabel || opt.useSkill;
  }

  state = {
    node: opt.next,
    atkCount: state.atkCount + (opt.addAtk ? 1 : 0),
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
