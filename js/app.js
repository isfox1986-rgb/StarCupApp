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
function createInitialState(preservedBuffs = null) {
  return {
    node: 'start',
    atkCount: 0,
    lastAtkTag: null,              // 單選/互斥標籤（例如劍聖：'swift' / 'gale'）
    lastAtkTags: [],               // 複選標籤陣列（例如弓之女神：['thunder', 'precision']）
    lastActionType: null,          // 記錄最近一次行動類型（'special' / 'none' 時禁止觸發迅捷賜福）
    pendingHitPowerBlessing: false,// 記錄「本次攻擊已命中，待角色自己的命中響應結束後再觸發威力賜福」
    powerBlessingNext: null,       // 記錄威力賜福確認後（或判定未命中後）要接著前往的節點
    usedSkills: [],                // 記錄本回合已發動過的技能 ID
    skillLabels: {},               // 記錄技能 ID 對應的中文顯示名稱
    actionLog: [],                 // 記錄本回合行動序
    buffs: preservedBuffs
      ? { ...preservedBuffs }
      : {
          powerBlessing: false,    // 祈禱師：威力賜福
          swiftBlessing: false     // 祈禱師：迅捷賜福
        }
  };
}

// 合併通用規則與角色專屬覆寫
function buildFlow(character) {
  return {
    ...COMMON_FLOW,
    ...(character.flowOverrides || {})
  };
}

// 從當前角色的 normal_action 自動抓出「主動攻擊」選項，
// 讓迅捷賜福能直接繼承該角色的勾選框（如劍聖的疾風技/烈風技、弓之女神的閃電箭/精準射擊）與後續導向
function getActiveCharAttackOption(currentState) {
  const normalNode = activeFlow.normal_action;
  if (!normalNode) return null;
  const opts = typeof normalNode.options === 'function' ? normalNode.options(currentState) : normalNode.options;
  if (!Array.isArray(opts)) return null;
  return opts.find((o) => o.addAtk) || null;
}

// 判斷指定節點是否「本身就已有命中/未命中二選一」（例如弓之女神的 attack_settle）
function isHitMissDecisionNodeById(nodeId, currentState) {
  const node = activeFlow[nodeId];
  if (!node) return false;
  const opts = typeof node.options === 'function' ? node.options(currentState) : (node.options || []);
  const hasHitOpt = opts.some((o) => o.label && o.label.includes('命中') && !o.label.includes('未命中'));
  const hasMissOpt = opts.some((o) => o.label && o.label.includes('未命中'));
  return hasHitOpt && hasMissOpt;
}

// 判斷是否為「命中階段結束、即將離開」的收尾節點
function isExitFromHitResponses(targetNode) {
  return targetNode === 'attack_settle' || targetNode === 'end';
}

// 判斷此次點擊是否要先插入「攻擊是否命中？」判斷節點
function shouldInterceptForHitCheck(currentState, opt, targetNode) {
  if (!currentState.buffs.powerBlessing) return false;
  if (
    opt.isResponse ||
    currentState.node === 'buff_power_hit_check' ||
    currentState.node === 'buff_power_blessing'
  ) {
    return false;
  }

  // 當這是一個主動攻擊、目標是 attack_settle，且該 attack_settle 本身沒有命中/未命中分支（如劍聖）
  if (
    opt.addAtk &&
    targetNode === 'attack_settle' &&
    !isHitMissDecisionNodeById('attack_settle', currentState)
  ) {
    return true;
  }

  // 劍聖的烈風技提示頁點「繼續」後若非第 3 刀（進入 attack_settle 且無內建命中/未命中）
  if (
    currentState.node === 'gale_skill' &&
    targetNode === 'attack_settle' &&
    !isHitMissDecisionNodeById('attack_settle', currentState)
  ) {
    return true;
  }

  return false;
}

// === 行動序位置切換（右側並排 / 按鈕下方） ===
const logPosSelect = document.getElementById('log-position-select');
const mainLayoutEl = document.getElementById('main-layout');
const actionLogPanelEl = document.getElementById('action-log-panel');
const actionLogBottomSlotEl = document.getElementById('action-log-bottom-slot');
const LOG_POS_KEY = 'starcup_log_position';

function applyLogPosition(pos) {
  if (!actionLogPanelEl || !mainLayoutEl || !actionLogBottomSlotEl) return;
  if (pos === 'bottom') {
    actionLogPanelEl.style.flex = 'none';
    actionLogPanelEl.style.width = '100%';
    actionLogBottomSlotEl.appendChild(actionLogPanelEl);
  } else {
    actionLogPanelEl.style.flex = '0 0 210px';
    actionLogPanelEl.style.width = '';
    mainLayoutEl.appendChild(actionLogPanelEl);
  }
}

if (logPosSelect) {
  const savedPos = localStorage.getItem(LOG_POS_KEY) || 'right';
  logPosSelect.value = savedPos;
  applyLogPosition(savedPos);

  logPosSelect.addEventListener('change', (e) => {
    const pos = e.target.value;
    localStorage.setItem(LOG_POS_KEY, pos);
    applyLogPosition(pos);
  });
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
  history = [];
  state = createInitialState();
  render();
});

// 綁定跨角色增益開關
const buffPowerBlessingCb = document.getElementById('buff-power-blessing');
const buffSwiftBlessingCb = document.getElementById('buff-swift-blessing');

function syncBuffCheckboxes() {
  if (buffPowerBlessingCb) buffPowerBlessingCb.checked = !!state.buffs.powerBlessing;
  if (buffSwiftBlessingCb) buffSwiftBlessingCb.checked = !!state.buffs.swiftBlessing;
}

if (buffPowerBlessingCb) {
  buffPowerBlessingCb.addEventListener('change', (e) => {
    state.buffs.powerBlessing = e.target.checked;
    render();
  });
}

if (buffSwiftBlessingCb) {
  buffSwiftBlessingCb.addEventListener('change', (e) => {
    state.buffs.swiftBlessing = e.target.checked;
    render();
  });
}

// 動態注入跨角色增益選項（完全不需要修改各角色檔案）
function getInjectedBuffOptions(currentState) {
  const injected = [];

  // 迅捷賜福：攻擊或法術行動結束後可響應，僅能接一次額外主動攻擊（特殊行動／無法行動不可觸發）
  const swiftAllowNodes = ['attack_settle', 'after_spell', 'end'];
  const isBlockedAction =
    currentState.lastActionType === 'special' ||
    currentState.lastActionType === 'none';

  if (
    currentState.buffs.swiftBlessing &&
    swiftAllowNodes.includes(currentState.node) &&
    !isBlockedAction &&
    !isHitMissDecisionNodeById(currentState.node, currentState)
  ) {
    injected.push({
      label: '【迅捷賜福】獲得一次額外主動攻擊',
      next: 'buff_swift_blessing',
      oncePerTurn: true,
      useSkill: 'buff_swift_blessing',
      skillLabel: '迅捷賜福'
    });
  }

  return injected;
}

// 將本次選擇的選項、勾選標籤與 skillLabel 轉成行動序顯示文字
function formatActionLogEntry(opt, selectedTag, selectedTags = []) {
  let entry = opt.label;
  const tagNames = [];

  if (selectedTag && opt.exclusiveTags) {
    const found = opt.exclusiveTags.find((t) => t.id === selectedTag);
    if (found) tagNames.push(found.label);
  }

  if (selectedTags.length > 0 && opt.multiTags) {
    selectedTags.forEach((id) => {
      const found = opt.multiTags.find((t) => t.id === id);
      if (found) tagNames.push(found.label);
    });
  }

  if (tagNames.length > 0) {
    entry += `（${tagNames.join('、')}）`;
  }

  if (opt.skillLabel && !entry.includes(opt.skillLabel)) {
    entry += ` [${opt.skillLabel}]`;
  }

  return entry;
}

// 判斷此次跳轉所屬的行動類型（純響應不覆蓋原行動類型）
function resolveActionType(currentState, opt, nextNode) {
  if (opt.isResponse) {
    return currentState.lastActionType;
  }
  const specialNodes = ['special_action', 'special_buy', 'special_synthesize', 'special_extract'];
  if (specialNodes.includes(nextNode) || specialNodes.includes(currentState.node)) {
    return 'special';
  }
  if (nextNode === 'cannot_act' || currentState.node === 'cannot_act') {
    return 'none';
  }
  if (opt.addAtk || nextNode === 'attack_settle' || nextNode === 'holy_sword') {
    return 'attack';
  }
  if (nextNode === 'after_spell' || (opt.label && opt.label.includes('法術'))) {
    return 'spell';
  }
  return currentState.lastActionType;
}

function render() {
  syncBuffCheckboxes();

  const current = activeFlow[state.node];
  document.getElementById('title').textContent =
    typeof current.title === 'function' ? current.title(state) : current.title;
  document.getElementById('desc').textContent =
    typeof current.desc === 'function' ? current.desc(state) : current.desc;
  document.getElementById('atk-count').textContent = `本回合主動攻擊次數：${state.atkCount}`;
  document.getElementById('step-count').textContent = `步驟：${history.length + 1}`;
  document.getElementById('undo-btn').disabled = history.length === 0;

  const optionsEl = document.getElementById('options');
  optionsEl.innerHTML = '';

  let baseOptions = typeof current.options === 'function' ? current.options(state) : current.options;

  // 若在「攻擊是否命中？」頁，將「未命中」導向原本的目標節點（例如 attack_settle）
  if (state.node === 'buff_power_hit_check' && state.powerBlessingNext) {
    baseOptions = baseOptions.map((opt) => {
      if (opt.label && opt.label.includes('未命中')) {
        return { ...opt, next: state.powerBlessingNext };
      }
      return opt;
    });
  }

  // 若在威力賜福確認頁，導向原本被攔截的目標節點（如 attack_settle、holy_sword 或 end）
  if (state.node === 'buff_power_blessing' && state.powerBlessingNext) {
    baseOptions = baseOptions.map((opt) => ({
      ...opt,
      next: state.powerBlessingNext
    }));
  }

  // 若在迅捷賜福結算頁，自動繼承當前角色主動攻擊的 exclusiveTags / multiTags / next
  if (state.node === 'buff_swift_blessing') {
    const charAtkOpt = getActiveCharAttackOption(state);
    if (charAtkOpt) {
      baseOptions = baseOptions.map((opt) => {
        if (!opt.addAtk) return opt;
        return {
          ...opt,
          exclusiveTags: charAtkOpt.exclusiveTags || opt.exclusiveTags,
          multiTags: charAtkOpt.multiTags || opt.multiTags,
          next: charAtkOpt.next || opt.next
        };
      });
    }
  }

  const rawOptions = [...baseOptions, ...getInjectedBuffOptions(state)];

  rawOptions.forEach((opt) => {
    const row = document.createElement('div');
    row.className = 'option-row';

    const btn = document.createElement('button');
    btn.className = 'btn-option';

    const isAlreadyUsed = opt.oncePerTurn && state.usedSkills.includes(opt.useSkill);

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

  // 渲染右側「這回合行動序」
  const actionLogEl = document.getElementById('action-log-list');
  if (actionLogEl) {
    actionLogEl.innerHTML = '';
    if (state.actionLog.length === 0) {
      actionLogEl.style.listStyle = 'none';
      actionLogEl.style.paddingLeft = '0';
      const empty = document.createElement('li');
      empty.style.color = '#64748b';
      empty.textContent = '尚無行動';
      actionLogEl.appendChild(empty);
    } else {
      actionLogEl.style.listStyle = 'decimal';
      actionLogEl.style.paddingLeft = '20px';
      state.actionLog.forEach((entry) => {
        const li = document.createElement('li');
        li.textContent = entry;
        li.style.marginBottom = '4px';
        actionLogEl.appendChild(li);
      });
    }
  }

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
  history.push({
    ...state,
    lastAtkTags: [...state.lastAtkTags],
    usedSkills: [...state.usedSkills],
    skillLabels: { ...state.skillLabels },
    actionLog: [...state.actionLog],
    buffs: { ...state.buffs }
  });

  const nextUsedSkills = [...state.usedSkills];
  const nextSkillLabels = { ...state.skillLabels };

  if (opt.useSkill && !nextUsedSkills.includes(opt.useSkill)) {
    nextUsedSkills.push(opt.useSkill);
    nextSkillLabels[opt.useSkill] = opt.skillLabel || opt.useSkill;
  }

  const nextBuffs = { ...state.buffs };
  if (opt.removeBuff && opt.removeBuff in nextBuffs) {
    nextBuffs[opt.removeBuff] = false;
  }

  const nextActionLog = [
    ...state.actionLog,
    formatActionLogEntry(opt, selectedTag, selectedTags)
  ];

  // 計算原本要前往的下一個節點
  const targetNode =
    typeof opt.next === 'function' ? opt.next(state, selectedTag, selectedTags) : opt.next;

  let nextNode = targetNode;
  let nextPendingHitPower = state.pendingHitPowerBlessing;
  let nextPowerBlessingNext =
    state.node === 'buff_power_blessing' ? null : state.powerBlessingNext;

  const isHitOption = opt.label && opt.label.includes('命中') && !opt.label.includes('未命中');
  const isMissOption = opt.label && opt.label.includes('未命中');

  // 1. 若剛在「威力賜福」確認頁完成選擇 → 清除排隊旗標並前往原目標節點
  if (state.node === 'buff_power_blessing') {
    nextPendingHitPower = false;
  }
  // 2. 若需要插入共用「攻擊是否命中？」判斷節點
  else if (shouldInterceptForHitCheck(state, opt, targetNode)) {
    nextNode = 'buff_power_hit_check';
    nextPowerBlessingNext = targetNode;
  }
  // 3. 若在共用「攻擊是否命中？」點選了命中 / 未命中
  else if (state.node === 'buff_power_hit_check') {
    if (isHitOption && nextBuffs.powerBlessing) {
      nextNode = 'buff_power_blessing';
      nextPendingHitPower = false;
    } else {
      nextPowerBlessingNext = null;
      nextPendingHitPower = false;
    }
  }
  // 4. 劍聖第 3 次攻擊（holy_sword 強制命中）：先判斷威力賜福，再觸發棄 X 抽 X
  else if (targetNode === 'holy_sword' && nextBuffs.powerBlessing && !opt.isResponse) {
    nextNode = 'buff_power_blessing';
    nextPowerBlessingNext = targetNode;
    nextPendingHitPower = false;
  }
  // 5. 角色自帶命中判斷頁（例如弓之女神或未來狂戰士）
  else if (isHitOption && nextBuffs.powerBlessing && !opt.isResponse) {
    if (isExitFromHitResponses(targetNode)) {
      nextNode = 'buff_power_blessing';
      nextPowerBlessingNext = targetNode;
      nextPendingHitPower = false;
    } else {
      nextPendingHitPower = true;
    }
  }
  // 6. 弓之女神的「精準射擊」（強制命中）
  else if (state.node === 'precision_shot' && nextBuffs.powerBlessing && !opt.isResponse) {
    if (isExitFromHitResponses(targetNode)) {
      nextNode = 'buff_power_blessing';
      nextPowerBlessingNext = targetNode;
      nextPendingHitPower = false;
    } else {
      nextPendingHitPower = true;
    }
  }
  // 7. 已走完角色自己的命中響應、準備回到 attack_settle 或 end 時，彈出排隊中的威力賜福
  else if (
    nextPendingHitPower &&
    nextBuffs.powerBlessing &&
    isExitFromHitResponses(targetNode)
  ) {
    nextNode = 'buff_power_blessing';
    nextPowerBlessingNext = targetNode;
    nextPendingHitPower = false;
  }
  // 8. 若明確選了未命中，清除排隊
  else if (isMissOption) {
    nextPendingHitPower = false;
  }

  const nextActionType = resolveActionType(state, opt, targetNode);

  state = {
    node: nextNode,
    atkCount: state.atkCount + (opt.addAtk ? 1 : 0),
    lastAtkTag: opt.addAtk ? selectedTag : state.lastAtkTag,
    lastAtkTags: opt.addAtk ? [...selectedTags] : state.lastAtkTags,
    lastActionType: nextActionType,
    pendingHitPowerBlessing: nextPendingHitPower,
    powerBlessingNext: nextPowerBlessingNext,
    usedSkills: nextUsedSkills,
    skillLabels: nextSkillLabels,
    actionLog: nextActionLog,
    buffs: nextBuffs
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
  state = createInitialState(state.buffs);
  render();
}

document.getElementById('undo-btn').addEventListener('click', undo);
document.getElementById('reset-btn').addEventListener('click', restart);

render();
