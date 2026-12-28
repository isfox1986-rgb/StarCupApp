// 互斥勾選標籤：同一張牌不會同時是疾風技與烈風技
const SWORD_SAINT_ATK_TAGS = [
  { id: 'swift', label: '疾風技' },
  { id: 'gale', label: '烈風技' }
];

// 共用提示：依主動攻擊次數顯示「聖劍」預告或觸發效果
function getHolySwordTip(atkCount) {
  if (atkCount === 2) {
    return '\n⚠️ 【聖劍預告】下一次主動攻擊即將觸發【聖劍】（強制命中）！';
  }
  if (atkCount === 3) {
    return '\n⚔️ 【聖劍】觸發！本次攻擊強制命中（對方無法應戰）。\n• 聖劍效果：可棄置 X 張牌，再抽 X 張牌（X ≤ 3，由玩家自行決定數值）。';
  }
  return '';
}

// 依剛才勾選的標籤產生對應的結算說明
function getTagResultTip(lastAtkTag) {
  if (lastAtkTag === 'gale') {
    return '\n🌪️ 【烈風技】若被攻擊的對手有「聖盾」，則此次攻擊無視聖盾且無法應戰。';
  }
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
          next: 'attack_settle',
          addAtk: true,
          exclusiveTags: SWORD_SAINT_ATK_TAGS
        },
        {
          label: '2. 使用法術（聖盾 / 中毒 / 虛弱）',
          next: 'end'
        }
      ]
    },
    attack_settle: {
      title: '攻擊結算結束後',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。${getHolySwordTip(state.atkCount)}${getTagResultTip(state.lastAtkTag)}\n攻擊結算完成，請選擇下一步：`;
      },
      options: (state) => {
        const list = [];
        let num = 1;

        // 若剛才打出的牌有勾選「疾風技」，動態出現額外主動攻擊選項
        if (state.lastAtkTag === 'swift') {
          list.push({
            label: `${num++}. 【疾風技接續】進行額外主動攻擊`,
            next: 'attack_settle',
            addAtk: true,
            exclusiveTags: SWORD_SAINT_ATK_TAGS
          });
        }

        // 劍影（消耗 1 水晶並打出一張攻擊牌，一樣可勾選疾風/烈風）
        list.push({
          label: `${num++}. 使用劍影（消耗 1 水晶，並打出一張攻擊牌）`,
          next: 'attack_settle',
          addAtk: true,
          useSkill: 'sword_shadow',
          skillLabel: '劍影',
          oncePerTurn: true,
          exclusiveTags: SWORD_SAINT_ATK_TAGS
        });

        // 風怒連擊（打出一張風系攻擊牌，一樣可勾選疾風/烈風）
        list.push({
          label: `${num++}. 使用風怒連擊（打出一張風系攻擊牌）`,
          next: 'attack_settle',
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
