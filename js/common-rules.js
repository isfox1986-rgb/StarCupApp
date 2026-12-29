export const COMMON_FLOW = {
  start: {
    title: '回合開始階段',
    desc: '確認是否有持續效果（如中毒、虛弱等）需要先結算。準備好後進入行動階段。',
    options: [
      { label: '進入行動階段', next: 'action' }
    ]
  },
  action: {
    title: '行動階段：選擇行動',
    desc: '請選擇本回合要執行的行動類型。',
    options: [
      { label: '1. 一般行動（主動攻擊 / 法術）', next: 'normal_action' },
      { label: '2. 特殊行動（購買 / 合成 / 提煉）', next: 'special_action' },
      { label: '3. 無法行動', next: 'cannot_act' }
    ]
  },
  normal_action: {
    title: '一般行動',
    desc: '請選擇要執行的主動攻擊或法術。',
    options: [
      { label: '1. 普通主動攻擊', next: 'attack_settle', addAtk: true },
      { label: '2. 使用法術（聖盾 / 中毒 / 虛弱）', next: 'end' }
    ]
  },
  special_action: {
    title: '特殊行動：選擇項目',
    desc: '請選擇要執行的特殊行動：',
    options: [
      { label: '1. 購買（手牌空間需 ≥ 3）', next: 'special_buy' },
      { label: '2. 合成（手牌空間需 ≥ 3、戰績區至少 3 能量）', next: 'special_synthesize' },
      { label: '3. 提煉', next: 'special_extract' }
    ]
  },
  special_buy: {
    title: '特殊行動：購買',
    desc: '確認手牌空間 ≥ 3。\n執行效果：\n• 抽 3 張牌\n• 戰績區 +1 寶石、+1 水晶',
    options: [
      { label: '購買完成 → 回合結束', next: 'end' }
    ]
  },
  special_synthesize: {
    title: '特殊行動：合成',
    desc: '確認手牌空間 ≥ 3 且戰績區至少有 3 能量。\n執行效果：\n• 抽 3 張牌\n• 移除戰績區 3 能量\n• 我方 +1 星杯\n• 對方士氣 -1',
    options: [
      { label: '合成完成 → 檢查勝利條件', next: 'check_victory' }
    ]
  },
  check_victory: {
    title: '勝利條件檢查',
    desc: '請確認目前是否達成以下任一勝利條件：',
    options: [
      { label: '1. 星杯數為 5', next: 'victory_grail' },
      { label: '2. 對方士氣為 0', next: 'victory_morale' },
      { label: '3. 尚未滿足 → 進入回合結束階段', next: 'end' }
    ]
  },
  victory_grail: {
    title: '遊戲勝利！（星杯數為 5）',
    desc: '我方已集齊 5 個星杯，恭喜贏得本場對局！',
    options: []
  },
  victory_morale: {
    title: '遊戲勝利！（對方士氣為 0）',
    desc: '對方士氣已歸 0，恭喜贏得本場對局！',
    options: []
  },
  victory: {
    title: '遊戲勝利！',
    desc: '已達成勝利條件（星杯達 5 或對方士氣歸 0），恭喜贏得本場對局！',
    options: []
  },
  special_extract: {
    title: '特殊行動：提煉',
    desc: '執行效果：\n• 拿取戰績區至多 2 能量',
    options: [
      { label: '提煉完成 → 回合結束', next: 'end' }
    ]
  },
  cannot_act: {
    title: '無法行動',
    desc: '當無法執行一般或特殊行動時，棄置指定手牌（或展示手牌）後結束回合。',
    options: [
      { label: '確認完畢 → 結束回合', next: 'end' }
    ]
  },
  attack_settle: {
    title: '普通主動攻擊結算',
    desc: (state) => `這是本回合第 ${state.atkCount} 次主動攻擊。結算傷害與應戰後，進入結束階段。`,
    options: [
      { label: '不攻擊，結束行動階段', next: 'end' }
    ]
  },
  // === 跨角色共用增益節點（祈禱師：威力賜福 / 迅捷賜福） ===
  buff_power_hit_check: {
    title: '攻擊是否命中？（威力賜福）',
    desc: (state) => `這是本回合第 ${state.atkCount} 次主動攻擊。因場上有【威力賜福】，請先確認本次攻擊是否命中：`,
    options: [
      {
        label: '1. 攻擊命中 → 確認【威力賜福】',
        next: 'buff_power_blessing',
        isResponse: true
      },
      {
        label: '2. 攻擊未命中',
        next: 'attack_settle',
        isResponse: true
      }
    ]
  },
  buff_power_blessing: {
    title: '【威力賜福】攻擊命中響應',
    desc: '本次攻擊已命中，是否發動【威力賜福】？（本次傷害 +2）',
    options: [
      {
        label: '1. 發動【威力賜福】（傷害 +2，移除勾選）',
        next: 'end',
        removeBuff: 'powerBlessing',
        isResponse: true,
        oncePerTurn: true,
        useSkill: 'buff_power_blessing',
        skillLabel: '威力賜福'
      },
      {
        label: '2. 不發動，繼續',
        next: 'end',
        isResponse: true
      }
    ]
  },
  buff_swift_blessing: {
    title: '【迅捷賜福】結算',
    desc: '獲得一次額外主動攻擊（不能接法術）。',
    options: [
      { label: '確認（移除迅捷賜福並執行主動攻擊）', next: 'attack_settle', addAtk: true, removeBuff: 'swiftBlessing' }
    ]
  },
  end: {
    title: '回合結束階段',
    desc: '檢查手牌是否超過上限，完成棄牌後將回合交給下一位玩家。',
    options: []
  }
};
