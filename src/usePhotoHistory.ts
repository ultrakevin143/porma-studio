import { useCallback, useReducer } from 'react';
import type { SetStateAction } from 'react';
import type { PhotoSettings } from './photo';
import { createHistory, historyReducer } from './history.mjs';

export function usePhotoHistory(initial: PhotoSettings) {
  const [state, dispatch] = useReducer(historyReducer, initial, createHistory);
  const setSettings = useCallback((value: SetStateAction<PhotoSettings>) => dispatch({ type: 'set', value, time: performance.now() }), []);
  const resetSettings = useCallback((value: PhotoSettings) => dispatch({ type: 'reset', value }), []);
  const begin = useCallback(() => dispatch({ type: 'begin' }), []);
  const end = useCallback(() => dispatch({ type: 'end' }), []);
  const cancel = useCallback(() => dispatch({ type: 'cancel' }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  return { settings: state.present as PhotoSettings, setSettings, resetSettings, begin, end, cancel, undo, redo,
    isEditing: state.baseline !== null, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}
