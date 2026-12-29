// 互斥勾選標籤：同一張牌不會同時是疾風技與烈風技
const SWORD_SAINT_ATK_TAGS = [
  { id: 'swift', label: '疾風技' },
  { id: 'gale', label: '烈風技' }
];

// 決定攻擊後的下一個頁面：烈風技 > 聖劍(第3次) > 一般結算
function getNextNodeAfterAttack(state, selectedTag) {
  if (selectedTag === 'gale') return 'gale_skill';
  if (state.atkCount === 2) return 'holy_sword'; // 這次按下去後 atkCount 會變 3
  return 'attack_settle';
}

// 共用提示：第 2 次主動攻擊時顯示「聖劍」預告
function getHolySwordPreview(atkCount) {
  if (atkCount === 2) {
    return '\n⚠️ 【聖劍預告】下一次主動攻擊即將觸發【聖劍】（強制命中）！';
  }
  return '';
}

// 疾風技提示（烈風技已改為獨立頁面顯示）
function getTagResultTip(lastAtkTag) {
  if (lastAtkTag === 'swift') {
    return '\n💨 【疾風技】本次攻擊結算後，可額外再進行一次主動攻擊。';
  }
  return '';
}

export default {
  id: 'sword-saint',
  name: '劍聖',
  flowOverrides: {
    normal_action: {
      title: '一般行動（劍聖）',
      desc: '請選擇要執行的行動（若打出的攻擊牌具有屬性，請先勾選後方欄位）：',
      options: [
        {
          label: '1. 普通主動攻擊',
          next: getNextNodeAfterAttack,
          addAtk: true,
          exclusiveTags: SWORD_SAINT_ATK_TAGS
        },
        {
          label: '2. 使用法術（聖盾 / 中毒 / 虛弱）',
          next: 'end'
        }
      ]
    },
    // 獨立的烈風技效果頁面
    gale_skill: {
      title: '🌪️ 【烈風技】觸發！',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。\n\n• 烈風技效果：若被攻擊的對手有「聖盾」，則此次攻擊無視聖盾且無法應戰。`;
      },
      options: [
        {
          label: '繼續',
          skillLabel: '烈風技',
          // 如果這次烈風技剛好是第 3 次攻擊，接著進入聖劍頁面
          next: (state) => (state.atkCount === 3 ? 'holy_sword' : 'attack_settle')
        }
      ]
    },
    // 獨立的聖劍觸發頁面：先顯示棄 X 抽 X，點「繼續」後記錄到已使用技能清單
    holy_sword: {
      title: '⚔️ 【聖劍】觸發！',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊，強制命中（對方無法應戰）。${getTagResultTip(state.lastAtkTag)}\n\n• 聖劍效果：可棄置 X 張牌，再抽 X 張牌（X ≤ 3，由玩家自行決定數值）。`;
      },
      options: [
        {
          label: '棄置 X 張牌，再抽 X 張牌',
          next: 'attack_settle',
          useSkill: 'holy_sword',
          skillLabel: '聖劍'
        }
      ]
    },
    attack_settle: {
      title: (state) => (state.atkCount === 3 ? '【聖劍】結算後' : '攻擊結算結束後'),
      desc: (state) => {
        if (state.atkCount === 3) {
          return `已完成【聖劍】（本回合第 3 次主動攻擊）。${getTagResultTip(state.lastAtkTag)}\n請選擇下一步：`;
        }
        return `這是本回合第 ${state.atkCount} 次主動攻擊。${getHolySwordPreview(state.atkCount)}${getTagResultTip(state.lastAtkTag)}\n攻擊結算完成，請選擇下一步：`;
      },
      options: (state) => {
        const list = [];
        let num = 1;

        // 剛才打出的牌是「疾風技」：只顯示疾風技接續與結束
        if (state.lastAtkTag === 'swift') {
          list.push({
            label: `${num++}. 【疾風技接續】進行額外主動攻擊`,
            next: getNextNodeAfterAttack,
            addAtk: true,
            exclusiveTags: SWORD_SAINT_ATK_TAGS
          });
          list.push({
            label: `${num}. 不攻擊，結束行動階段`,
            next: 'end'
          });
          return list;
        }

        // 非疾風技時，顯示劍影與風怒連擊（標註回合限定）
        list.push({
          label: `${num++}. 使用劍影（消耗 1 水晶，並打出一張攻擊牌）（回合限定）`,
          next: getNextNodeAfterAttack,
          addAtk: true,
          useSkill: 'sword_shadow',
          skillLabel: '劍影',
          oncePerTurn: true,
          exclusiveTags: SWORD_SAINT_ATK_TAGS
        });

        list.push({
          label: `${num++}. 使用風怒連擊（打出一張風系攻擊牌）（回合限定）`,
          next: getNextNodeAfterAttack,
          addAtk: true,
          useSkill: 'wind_fury',
          skillLabel: '風怒連擊',
          oncePerTurn: true,
          exclusiveTags: SWORD_SAINT_ATK_TAGS
        });

        list.push({
          label: `${num}. 不攻擊，結束行動階段`,
          next: 'end'
        });

        return list;
      }
    }
  }
};
