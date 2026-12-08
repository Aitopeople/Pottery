import { Component, type ErrorInfo, type ReactNode } from "react";
import { messages } from "./i18n.tsx";

interface Props {
  /** Screen name shown in the message. */
  name: string;
  children: ReactNode;
}

interface State {
  error?: Error;
}

/**
 * Catches a render error in one screen so the rail and the other screens keep working. Without it,
 * React unmounts the whole tree and the dashboard goes blank. Class component: React has no hook for this.
 * It reads messages() at render; App re-renders it on a language switch.
 */
export class ScreenBoundary extends Component<Props, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[pottery] ${this.props.name}`, error, info.componentStack);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    const t = messages().app;
    return (
      <div className="pad">
        <div className="notice error" role="alert">
          <p>{t.screenError(this.props.name, error.message)}</p>
          <button className="secondary small" onClick={() => this.setState({ error: undefined })}>
            {t.retry}
          </button>
        </div>
      </div>
    );
  }
}
