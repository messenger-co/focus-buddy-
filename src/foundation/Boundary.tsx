import { Component, type ReactNode } from "react";
import { Crashed } from "../shell/LostPage";

/** Keeps a broken page from taking the rest of the site with it. `root`: nothing of the site is left around it. */
export default class Boundary extends Component<{ children: ReactNode; root?: boolean }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const page = (
      <div className="route-view">
        <Crashed />
      </div>
    );
    if (!this.props.root) return page;
    return (
      <div className="app">
        <div className="workspace workspace-topnav">
          <main className="ui-main" data-frame="page">
            {page}
          </main>
        </div>
      </div>
    );
  }
}
