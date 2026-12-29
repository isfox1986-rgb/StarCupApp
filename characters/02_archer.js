// 互斥勾選標籤：閃電箭與精準射擊
const ARCHER_ATK_TAGS = [
  { id: 'thunder', label: '雷系（閃電箭）' },
  { id: 'precision', label: '精準射擊' }
];

// 決定攻擊後的下一個頁面：閃電箭 > 精準射擊 > 一般攻擊結算
function getNextNodeAfterAttack(state, selectedTag) {
  if (selectedTag === 'thunder') return 'thunder_arrow';
  if (selectedTag === 'precision') return 'precision_shot';
  return 'attack_settle';
}

export default {
  id: 'archer',
  name: '弓之女神',
  flowOverrides: {
    normal_action: {
      title: '一般行動（弓之女神）',
      desc: '請選擇要執行的行動（若打出的攻擊牌具有屬性或發動響應，請先勾選後方欄位）：',
      options: [
        {
          label: '1. 普通主動攻擊',
          next: getNextNodeAfterAttack,
          addAtk: true,
          exclusiveTags: ARCHER_ATK_TAGS
        },
        {
          label: '2. 使用法術（聖盾 / 中毒 / 虛弱）',
          next: 'end'
        },
        {
          label: '3. 使用獨有卡（閃光陷阱）',
          next: 'flash_trap'
        },
        {
          label: '4. 發動【狙擊】（消耗 1 能量）（回合限定）',
          next: 'snipe',
          useSkill: 'snipe',
          skillLabel: '狙擊',
          oncePerTurn: true
        }
      ]
    },
    // 獨有卡：閃光陷阱（與常規法術分開）
    flash_trap: {
      title: '✨ 獨有卡：【閃光陷阱】',
      desc: '對目標造成 2 點法術傷害。\n結算完成後，結束行動階段。',
      options: [
        {
          label: '繼續',
          skillLabel: '閃光陷阱',
          next: 'end'
        }
      ]
    },
    // 狙擊：獨立頁面顯示效果與消耗
    snipe: {
      title: '🎯 【狙擊】發動！',
      desc: '消耗 1 能量（寶石或水晶）。\n\n• 狙擊效果：目標玩家補牌直到手牌數達 5 張，並獲得 1 個額外攻擊行動。',
      options: [
        {
          label: '繼續',
          skillLabel: '狙擊',
          next: 'snipe_after'
        }
      ]
    },
    snipe_after: {
      title: '【狙擊】結算後：額外攻擊行動',
      desc: '請選擇是否執行額外主動攻擊（可勾選「雷系（閃電箭）」或「精準射擊」）：',
      options: [
        {
          label: '1. 進行額外主動攻擊',
          next: getNextNodeAfterAttack,
          addAtk: true,
          exclusiveTags: ARCHER_ATK_TAGS
        },
        {
          label: '2. 不攻擊，結束行動階段',
          next: 'end'
        }
      ]
    },
    // 獨立的閃電箭提示頁
    thunder_arrow: {
      title: '⚡ 【閃電箭】觸發！',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。\n\n• 閃電箭效果：無法應戰。`;
      },
      options: [
        {
          label: '繼續',
          skillLabel: '閃電箭',
          next: 'attack_settle'
        }
      ]
    },
    // 獨立的精準射擊提示頁
    precision_shot: {
      title: '🎯 【精準射擊】發動！',
      desc: (state) => {
        return `主動攻擊或應戰時響應（本回合第 ${state.atkCount} 次主動攻擊）。\n\n• 精準射擊效果：強制命中，但傷害為 1。`;
      },
      options: [
        {
          label: '繼續',
          skillLabel: '精準射擊',
          next: 'end'
        }
      ]
    },
    // 攻擊結算：確認是否命中
    attack_settle: {
      title: '攻擊結算（弓之女神）',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。\n請確認本次攻擊是否命中：`;
      },
      options: [
        {
          label: '1. 攻擊命中',
          next: 'end'
        },
        {
          label: '2. 攻擊未命中 → 是否發動【貫穿射擊】',
          next: 'piercing_shot'
        }
      ]
    },
    // 貫穿射擊：攻擊未命中時觸發
    piercing_shot: {
      title: '🏹 【貫穿射擊】（攻擊未命中）',
      desc: '當主動攻擊未命中時，可棄置 1 張法術牌，對目標造成 2 點法術傷害。',
      options: [
        {
          label: '1. 發動【貫穿射擊】（棄置 1 張法術牌，造成 2 點法術傷害）',
          next: 'end'
        },
        {
          label: '2. 不發動',
          next: 'end'
        }
      ]
    }
  }
};
