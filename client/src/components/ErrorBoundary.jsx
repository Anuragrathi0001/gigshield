import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bg flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-lg w-full text-center border-t-4 border-danger">
            <h1 className="text-3xl font-extrabold text-primary mb-4">Oops! Something went wrong.</h1>
            <p className="text-gray-600 mb-6 font-medium">We hit a snag while rendering this page. Our team has been notified.</p>
            <div className="bg-gray-50 p-4 rounded-xl text-left overflow-auto mb-6 text-sm font-mono text-danger border border-red-100">
              {this.state.error?.toString()}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="bg-primary text-white font-bold py-3 px-8 rounded-xl hover:opacity-90 transition shadow-md"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
