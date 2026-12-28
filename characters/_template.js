export default {
  id: 'char-id',      // 英文小寫與連字號，不可重複
  name: '角色名稱',    // 下拉選單顯示的中文名稱
  flowOverrides: {
    // 只需要寫出「跟通用規則不一樣」的節點即可，沒寫的會自動沿用 common-rules.js
    normal_action: {
      title: '一般行動（角色名稱）',
      desc: '請選擇要執行的行動。',
      options: [
        { label: '1. 普通主動攻擊', next: 'attack_settle', addAtk: true },
        { label: '2. 使用法術（聖盾 / 中毒 / 虛弱）', next: 'end' }
      ]
    },
    attack_settle: {
      title: '攻擊結算結束後',
      desc: (state) => `這是本回合第 ${state.atkCount} 次主動攻擊。`,
      options: [
        // 若是「一回合限用一次」的技能，加上 useSkill、skillLabel 與 oncePerTurn: true
        // {
        //   label: '1. 專屬技能（回合限定）',
        //   next: 'skill_node',
        //   useSkill: 'skill_id',
        //   skillLabel: '專屬技能',
        //   oncePerTurn: true
        // },
        { label: '不攻擊，結束行動階段', next: 'end' }
      ]
    }
  }
};
