import { Component, type ErrorInfo, type ReactNode } from "react";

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
 */
export class ScreenBoundary extends Component<Props, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[pottery] ${this.props.name} 화면 오류`, error, info.componentStack);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="pad">
        <div className="notice error" role="alert">
          <p>
            {this.props.name} 화면을 그리다 오류가 났다: {error.message}
          </p>
          <button className="secondary small" onClick={() => this.setState({ error: undefined })}>
            다시 시도
          </button>
        </div>
      </div>
    );
  }
}
