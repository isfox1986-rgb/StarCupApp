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

export default {
  id: 'sword-saint',
  name: '劍聖',
  flowOverrides: {
    normal_action: {
      title: '一般行動（劍聖）',
      desc: '請選擇要執行的行動。',
      options: [
        { label: '1. 普通主動攻擊', next: 'attack_settle', addAtk: true },
        { label: '2. 使用疾風技卡牌', next: 'swift_wind_settle', addAtk: true },
        { label: '3. 使用法術（聖盾 / 中毒 / 虛弱）', next: 'end' }
      ]
    },
    attack_settle: {
      title: '普通主動攻擊結束後',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。${getHolySwordTip(state.atkCount)}\n攻擊結算完成，請選擇下一步：`;
      },
      options: [
        { label: '1. 使用劍影（消耗 1 水晶，並打出一張攻擊牌）', next: 'sword_shadow', addAtk: true, useSkill: 'sword_shadow', skillLabel: '劍影', oncePerTurn: true },
        { label: '2. 使用風怒連擊（打出一張風系攻擊牌）', next: 'wind_fury', addAtk: true, useSkill: 'wind_fury', skillLabel: '風怒連擊', oncePerTurn: true },
        { label: '3. 不攻擊，結束行動階段', next: 'end' }
      ]
    },
    swift_wind_settle: {
      title: '使用疾風技卡牌結束後',
      desc: (state) => {
        return `這是本回合第 ${state.atkCount} 次主動攻擊。${getHolySwordTip(state.atkCount)}\n疾風技結算完成，請選擇接續的行動：`;
      },
      options: [
        { label: '1. 普通主動攻擊', next: 'attack_settle', addAtk: true },
        { label: '2. 使用疾風技卡牌', next: 'swift_wind_settle', addAtk: true },
        { label: '3. 不攻擊，結束行動階段', next: 'end' }
      ]
    },
    sword_shadow: {
      title: '【劍影】結算結束後',
      desc: (state) => {
        return `消耗 1 水晶，並打出一張攻擊牌（本回合第 ${state.atkCount} 次主動攻擊）。${getHolySwordTip(state.atkCount)}\n【劍影】結算完成，請依剛才打出的牌選擇下一步：`;
      },
      options: [
        { label: '1. 剛才使用的是「疾風技」→ 接續普通主動攻擊', next: 'attack_settle', addAtk: true },
        { label: '2. 剛才使用的是「疾風技」→ 繼續使用疾風技卡牌', next: 'swift_wind_settle', addAtk: true },
        { label: '3. 使用風怒連擊（打出一張風系攻擊牌）', next: 'wind_fury', addAtk: true, useSkill: 'wind_fury', skillLabel: '風怒連擊', oncePerTurn: true },
        { label: '4. 不攻擊，結束行動階段', next: 'end' }
      ]
    },
    wind_fury: {
      title: '【風怒連擊】結算結束後',
      desc: (state) => {
        return `打出一張風系攻擊牌（本回合第 ${state.atkCount} 次主動攻擊）。${getHolySwordTip(state.atkCount)}\n【風怒連擊】結算完成，請依剛才打出的牌選擇下一步：`;
      },
      options: [
        { label: '1. 剛才使用的是「疾風技」→ 接續普通主動攻擊', next: 'attack_settle', addAtk: true },
        { label: '2. 剛才使用的是「疾風技」→ 繼續使用疾風技卡牌', next: 'swift_wind_settle', addAtk: true },
        { label: '3. 使用劍影（消耗 1 水晶，並打出一張攻擊牌）', next: 'sword_shadow', addAtk: true, useSkill: 'sword_shadow', skillLabel: '劍影', oncePerTurn: true },
        { label: '4. 不攻擊，結束行動階段', next: 'end' }
      ]
    }
  }
};
