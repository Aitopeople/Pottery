import * as React from "react";

interface BoundaryProps {
  children: React.ReactNode;
  fallback: (retry: () => void, error: unknown) => React.ReactNode;
  onError?: (error: unknown, info: React.ErrorInfo) => void;
}

/** Use a record or route key when the protected content changes. */
export class ErrorBoundary extends React.Component<BoundaryProps, {failure?: {error: unknown}}> {
  state: {failure?: {error: unknown}} = {};
  static getDerivedStateFromError(error: unknown) { return {failure: {error}}; }
  componentDidCatch(error: unknown, info: React.ErrorInfo) { this.props.onError?.(error, info); }
  render() {
    return this.state.failure
      ? this.props.fallback(() => this.setState({failure: undefined}), this.state.failure.error)
      : this.props.children;
  }
}
