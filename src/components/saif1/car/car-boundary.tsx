import { Component, type ReactNode } from "react";

/**
 * The 3D stage depends on a model file that is not in the repository. If it
 * (or the lazy 3D chunk) fails to load, the loader throws, and without this the
 * router's root error screen replaces the whole home page. Render nothing
 * instead: a missing car, not a dead page.
 */
export class CarBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.warn("3D car stage failed to load; the page continues without it.", error);
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
