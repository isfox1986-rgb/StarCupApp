export default {
  id: 'sealer',
  name: '封印師',
  flowOverrides: {
    normal_action: {
      title: '一般行動（封印師）',
      desc: '請選擇要執行的行動：',
      options: [
        {
          label: '1. 普通主動攻擊',
          next: 'attack_settle',
          addAtk: true
        },
        {
          label: '2. 使用法術（聖盾 / 中毒 / 虛弱）',
          next: 'after_spell'
        },
        {
          label: '3. 使用獨有卡（水/火/風/地/雷之封印）',
          next: 'seal_card'
        },
        {
          label: '4. 發動【五系束縛】（消耗 1 能量）',
          next: 'five_element_bind'
        },
        {
          label: '5. 發動【封印破碎】（消耗 1 能量）',
          next: 'seal_break'
        }
      ]
    },
    // 獨有卡：水/火/風/地/雷之封印（與常規法術分開）
    seal_card: {
      title: '📜 獨有卡：【水/火/風/地/雷之封印】',
      desc: '將對應系別的封印置於對手面前（同一角色面前不能存在兩張以上的同系別封印）。\n\n• 效果：當對手打出或展示對應封印系別的卡牌時，受到 3 點法術傷害，之後移除該封印。',
      options: [
        {
          label: '繼續',
          next: 'after_spell'
        }
      ]
    },
    // 使用法術、獨有卡、五系束縛或封印破碎後：提示是否發動「法術激盪」
    after_spell: {
      title: '法術結算完成後',
      desc: '可選擇是否發動【法術激盪】追加一次普通主動攻擊：',
      options: [
        {
          label: '1. 發動【法術激盪】（追加一次普通主動攻擊）',
          next: 'attack_settle',
          addAtk: true,
          useSkill: 'magic_surge',
          skillLabel: '法術激盪'
        },
        {
          label: '2. 不發動，結束行動階段',
          next: 'end'
        }
      ]
    },
    // 五系束縛（消耗 1 能量，法術行動，結算後可接續法術激盪）
    five_element_bind: {
      title: '🔒 【五系束縛】發動！',
      desc: '消耗 1 能量（寶石或水晶），將「五系束縛」置於目標對手面前。\n\n• 效果：輪到對手回合時，對手須選擇：\n  1. 抽 2+X 張牌（X = 場上存在的封印數）\n  2. 跳過行動階段',
      options: [
        {
          label: '繼續',
          next: 'after_spell'
        }
      ]
    },
    // 封印破碎（消耗 1 能量，法術行動，結算後可接續法術激盪）
    seal_break: {
      title: '💥 【封印破碎】發動！',
      desc: '消耗 1 能量（寶石或水晶）。\n\n• 效果：將場上的 1 個基礎效果（中毒 / 虛弱 / 聖盾）拿到手中。',
      options: [
        {
          label: '繼續',
          next: 'after_spell'
        }
      ]
    },
    // 普通主動攻擊結算
    attack_settle: {
      title: '攻擊結算（封印師）',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。\n攻擊結算完成，請結束行動階段。`;
      },
      options: [
        {
          label: '結束行動階段',
          next: 'end'
        }
      ]
    }
  }
};
