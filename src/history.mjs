const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const createHistory = present => ({ present, past: [], future: [], baseline: null, mergeKey: '', time: 0 });
export function historyReducer(state, action) {
  const { present, past, future, baseline } = state;
  switch (action.type) {
    case 'reset': return createHistory(action.value);
    case 'begin': return baseline ? state : { ...state, baseline: present, mergeKey: '' };
    case 'cancel': return baseline ? { ...state, present: baseline, baseline: null, mergeKey: '' } : state;
    case 'end': return baseline ? { ...state, baseline: null, past: equal(present, baseline) ? past : [...past, baseline].slice(-50), future: equal(present, baseline) ? future : [], mergeKey: '' } : state;
    case 'undo': {
      if (baseline && !equal(present, baseline)) return { ...state, present: baseline, baseline: null, future: [present, ...future], mergeKey: '' };
      if (!past.length) return state;
      return { ...state, present: past.at(-1), past: past.slice(0, -1), future: [present, ...future].slice(0, 50), baseline: null, mergeKey: '' };
    }
    case 'redo': return future.length ? { ...state, present: future[0], past: [...past, present].slice(-50), future: future.slice(1), baseline: null, mergeKey: '' } : state;
    case 'set': {
      const next = typeof action.value === 'function' ? action.value(present) : action.value;
      if (equal(next, present)) return state;
      if (baseline) return { ...state, present: next };
      const mergeKey = Object.keys(next).filter(key => next[key] !== present[key]).sort().join(',');
      const merge = state.mergeKey === mergeKey && action.time - state.time < 600;
      return { ...state, present: next, past: merge ? past : [...past, present].slice(-50), future: [], mergeKey, time: action.time };
    }
    default: return state;
  }
}
