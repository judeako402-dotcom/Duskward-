/**
 * Headless input snapshot structure separating raw DOM/touch listeners from simulation rules.
 * Ready for incremental migration of keyboard/mouse/touch state out of `engine.ts`.
 */
export interface InputSnapshot {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  pointerActive: boolean;
  firing: boolean;
  dashPressed: boolean;
  reloadPressed: boolean;
  shovePressed: boolean;
  molotovPressed: boolean;
  flarePressed: boolean;
  swapPressed: boolean;
  interactHeld: boolean;
}

export function createEmptyInputSnapshot(): InputSnapshot {
  return {
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    pointerActive: false,
    firing: false,
    dashPressed: false,
    reloadPressed: false,
    shovePressed: false,
    molotovPressed: false,
    flarePressed: false,
    swapPressed: false,
    interactHeld: false,
  };
}

export function clearOneShotInputs(input: InputSnapshot): void {
  input.dashPressed = false;
  input.reloadPressed = false;
  input.shovePressed = false;
  input.molotovPressed = false;
  input.flarePressed = false;
  input.swapPressed = false;
}
