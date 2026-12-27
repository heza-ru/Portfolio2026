/** Share of the gap to close this frame. `k` is the share at 60 frames a second;
    the result feels the same at any refresh rate. `dt` in seconds. */
export const damp = (k, dt) => 1 - (1 - k) ** (dt * 60)
